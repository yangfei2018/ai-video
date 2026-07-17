/**
 * LLM 电商提示词增强
 *
 * 用豆包大模型把中文商品描述改写为英文分镜 Prompt + 中文预览稿（一次调用）。
 * LLM 未配置或调用失败时，自动降级为规则模板引擎（prompt-enhancer.ts）。
 *
 * 前端展示中文可编辑稿，实际提交 Seedance 用英文稿。
 */
import { chatComplete, isLLMConfigured } from "./llm";
import { enhancePrompt, detectCategory, detectHook, type EnhancePromptOptions } from "@/lib/prompt-enhancer";

export interface SmartEnhanceOptions extends EnhancePromptOptions {
  /** 图生视频时为 true：提示 LLM 以首帧图为基础设计运镜 */
  hasImage?: boolean;
}

export interface SmartEnhanceResult {
  /** 英文 Prompt（提交 Seedance） */
  prompt: string;
  /** 中文稿（仅展示/编辑） */
  promptZh?: string;
  /** llm = 豆包增强；rules = 规则引擎降级；raw = 未增强 */
  source: "llm" | "rules" | "raw";
  /** 降级为 rules 时的原因 */
  fallbackReason?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  fashion: "fashion & apparel",
  beauty: "beauty & skincare",
  electronics: "consumer electronics",
  food: "food & beverage",
  jewelry: "jewelry & accessories",
  default: "general e-commerce product",
};

function segmentGuide(duration: number): string {
  if (duration <= 6) {
    return `The video is only ${duration} seconds. Use exactly 2 shots: [HOOK - 2s] then [SHOWCASE - remaining]. Do NOT cram more scenes.`;
  }
  if (duration <= 11) {
    return `The video is ${duration} seconds. Use exactly 3 shots: [HOOK - 2s], [SHOWCASE - ${duration - 4}s], [FINALE - 2s].`;
  }
  return `The video is ${duration} seconds. Use 5-shot: [HOOK - 2s], [SHOWCASE - 3-5s], [DETAIL - 3-5s], [LIFESTYLE - 2-3s], [FINALE - 2s].`;
}

function buildSystemPrompt(opts: SmartEnhanceOptions, duration: number, aspectRatio: string): string {
  return [
    "You are a senior TikTok e-commerce ad director. Convert the user's product description into a detailed production-ready storyboard.",
    "",
    "Rules:",
    `1. ${segmentGuide(duration)}`,
    "2. Extract real selling points; design each shot to prove them visually. Do not invent features.",
    "3. Concrete camera moves (dolly-in, macro push-in, 360 orbit...), lighting setup, color grade.",
    "4. Same product in every shot.",
    opts.hasImage
      ? "5. Animate from the provided product photo as first frame; do not change product appearance."
      : "5. Strong scroll-stopping hook in first 2 seconds.",
    `6. Include [LIGHTING], [COLOR GRADE], [MUSIC], and Technical line with ${aspectRatio}.`,
    "",
    "Output format — NO markdown fences, NO extra commentary:",
    "",
    "[EN]",
    "<English Seedance-generation prompt: all shots in one paragraph, detailed camera moves, lighting, color grade, music, technical format>",
    "",
    "[ZH]",
    "<完整中文分镜导演稿,每个镜头详细展开,格式如下:>",
    "第0-X秒（镜头名）",
    "画面：<详细描述场景、构图、人物动作、产品状态>",
    "运镜：<具体运镜方式,摄影术语保留英文>",
    "卖点：<该镜头要传达的核心卖点>",
    "（所有镜头逐一写完）",
    "[灯光 / 色调 / 配乐]",
    "<灯光方案> / <色调方案> / <配乐建议,音乐风格+BPM>",
  ].join("\n");
}

function buildUserMessage(input: string, opts: SmartEnhanceOptions): string {
  const category = opts.category || detectCategory(input);
  const hook = opts.hook || detectHook(input);
  const parts = [
    `Product description: ${input}`,
    `Product category: ${CATEGORY_LABELS[category] || CATEGORY_LABELS.default}`,
    `Preferred hook style: ${hook}`,
  ];
  if (opts.scriptSkeleton?.trim()) {
    parts.push(`Proven storyboard skeleton (adapt subject only):\n${opts.scriptSkeleton.trim()}`);
  }
  return parts.join("\n");
}

function sanitizeLLMOutput(text: string): string {
  return text
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/g, "")
    .trim();
}

/** 解析 [EN] / [ZH] 双语文稿 */
function parseBilingualOutput(text: string): { en: string; zh?: string } {
  const sanitized = sanitizeLLMOutput(text);
  const enMatch = sanitized.match(/\[EN\]\s*\n?([\s\S]*?)(?=\n\s*\[(?:ZH|中文)\])/i);
  const zhMatch = sanitized.match(/\[(?:ZH|中文)\]\s*\n?([\s\S]*)$/i);

  if (enMatch?.[1]?.trim()) {
    return { en: enMatch[1].trim(), zh: zhMatch?.[1]?.trim() || undefined };
  }
  // 回退：没有标记时整段当作英文
  return { en: sanitized };
}

/** 规则引擎降级时构造可读中文摘要 */
function buildRulesChinese(userInput: string, english: string, duration: number): string {
  return [
    `【商品】${userInput.trim().slice(0, 160)}`,
    `【时长】约 ${duration} 秒电商带货分镜（模板脚本）`,
    "【说明】可直接点生成，或修改后点生成。",
    "",
    "【英文脚本预览】",
    english.slice(0, 500) + (english.length > 500 ? "…" : ""),
  ].join("\n");
}

/**
 * 智能增强：优先 LLM 生成中英双语，失败降级规则引擎。
 */
export async function enhancePromptSmart(
  userInput: string,
  options: SmartEnhanceOptions = {}
): Promise<SmartEnhanceResult> {
  const trimmed = userInput.trim();
  if (!trimmed) return { prompt: trimmed, source: "raw" };
  if (options.skipEnhance) return { prompt: trimmed, source: "raw" };

  const duration = options.duration || 10;
  const aspectRatio = options.aspectRatio || "9:16";

  let fallbackReason = "未配置 ARK_API_KEY / SEEDANCE_API_KEY";
  if (isLLMConfigured()) {
    try {
      const text = await chatComplete(
        [
          { role: "system", content: buildSystemPrompt(options, duration, aspectRatio) },
          { role: "user", content: buildUserMessage(trimmed, options) },
        ],
        { temperature: 0.7, maxTokens: 2400, timeoutMs: 300000, retries: 0 }
      );
      const { en, zh } = parseBilingualOutput(text);
      if (en.length >= 50 && en.length <= 4000) {
        return {
          prompt: en,
          promptZh: zh || buildRulesChinese(trimmed, en, duration),
          source: "llm",
        };
      }
      fallbackReason = `LLM 输出长度异常（${en.length} 字符）`;
    } catch (e) {
      fallbackReason = e instanceof Error ? e.message : String(e);
    }
    console.warn("[llm-enhancer] LLM 增强失败，降级规则引擎:", fallbackReason);
  } else {
    console.warn("[llm-enhancer]", fallbackReason);
  }

  const rulesEn = enhancePrompt(trimmed, options);
  return {
    prompt: rulesEn,
    promptZh: buildRulesChinese(trimmed, rulesEn, duration),
    source: "rules",
    fallbackReason,
  };
}

/**
 * 将用户修改后的中文分镜同步为英文 Seedance Prompt（仅规则引擎兜底）。
 */
export async function syncChineseStoryboardToEnglish(
  chineseScript: string,
  options: { aspectRatio?: string; duration?: number } = {}
): Promise<string | null> {
  if (!isLLMConfigured()) return null;
  const aspectRatio = options.aspectRatio || "9:16";
  const duration = options.duration || 10;
  try {
    const text = await chatComplete(
      [
        {
          role: "system",
          content: [
            "You convert a Chinese e-commerce video storyboard into ONE English Seedance generation prompt.",
            "Keep shot structure and selling points. Output English only — no Chinese, no markdown.",
            `Target duration ~${duration}s, aspect ${aspectRatio}. Include lighting/color/music/technical.`,
          ].join(" "),
        },
        { role: "user", content: chineseScript },
      ],
      { temperature: 0.4, maxTokens: 1600, timeoutMs: 120000, retries: 0 }
    );
    const cleaned = sanitizeLLMOutput(text).replace(/^\[EN\]\s*/i, "").trim();
    if (cleaned.length >= 40 && cleaned.length <= 4000) return cleaned;
  } catch (e) {
    console.warn("[llm-enhancer] 中文→英文同步失败:", e instanceof Error ? e.message : e);
  }
  return null;
}
