/**
 * LLM 电商导演提示词增强
 *
 * 用豆包大模型把中文商品描述改写为英文分镜 Prompt（真正的卖点提炼 + 镜头设计 + 翻译）。
 * LLM 未配置或调用失败时，自动降级为规则模板引擎（prompt-enhancer.ts）。
 *
 * 前端展示中文可编辑稿，实际提交 Seedance 始终用英文稿。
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
  /** 中文稿（仅展示/编辑），有则优先给用户看 */
  promptZh?: string;
  /** llm = 豆包增强；rules = 规则引擎降级；raw = 未增强 */
  source: "llm" | "rules" | "raw";
  /** 降级为 rules 时的原因，便于排查 */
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
    return `The video is only ${duration} seconds. Use exactly 2 shots: [OPENING HOOK - 2 seconds] then [PRODUCT SHOWCASE - remaining seconds]. Do NOT cram more scenes in.`;
  }
  if (duration <= 11) {
    return `The video is ${duration} seconds. Use exactly 3 shots: [OPENING HOOK - 2 seconds], [PRODUCT SHOWCASE - ${duration - 4} seconds], [FINALE - 2 seconds].`;
  }
  return `The video is ${duration} seconds. Use the full 5-shot structure: [OPENING HOOK - 2 seconds], [PRODUCT SHOWCASE - 3-5 seconds], [DETAIL PROGRESSION - 3-5 seconds], [LIFESTYLE CONTEXT - 2-3 seconds], [FINALE - 2 seconds].`;
}

function buildSystemPrompt(opts: SmartEnhanceOptions, duration: number, aspectRatio: string): string {
  return [
    "You are a senior TikTok e-commerce ad director. Convert the user's product description into a production-ready video storyboard.",
    "",
    "Rules:",
    `1. ${segmentGuide(duration)}`,
    "2. Extract real selling points; design each shot to prove them visually. Do not invent features.",
    "3. Concrete camera moves, lighting, color grade for the category.",
    "4. Same product in every shot.",
    opts.hasImage
      ? "5. Animate from the provided product photo as first frame; do not change product appearance."
      : "5. Strong hook in the first 2 seconds.",
    `6. Include [LIGHTING], [COLOR GRADE], [MUSIC], and Technical line with ${aspectRatio}.`,
    "7. Output EXACTLY this format (no markdown fences):",
    "[EN]",
    "<full English Seedance prompt>",
    "[ZH]",
    "<Chinese storyboard for merchant editing: keep shot labels, describe camera/lighting in Chinese, keep product names accurate>",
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
    parts.push(
      `Proven storyboard skeleton (adapt subject only):\n${opts.scriptSkeleton.trim()}`
    );
  }
  return parts.join("\n");
}

function sanitizeLLMOutput(text: string): string {
  return text
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/g, "")
    .trim();
}

/** 解析 [EN] / [ZH]|[中文] 双语文稿 */
function parseBilingualOutput(text: string): { en: string; zh?: string } {
  const sanitized = sanitizeLLMOutput(text);
  const enMatch = sanitized.match(/\[EN\]\s*\n?([\s\S]*?)(?=\n\s*\[(?:ZH|中文)\])/i);
  const zhMatch = sanitized.match(/\[(?:ZH|中文)\]\s*\n?([\s\S]*)$/i);

  if (enMatch?.[1]?.trim()) {
    return { en: enMatch[1].trim(), zh: zhMatch?.[1]?.trim() || undefined };
  }
  return { en: sanitized };
}

/** 规则引擎降级时构造可读中文摘要 */
function buildRulesChinese(userInput: string, english: string, duration: number): string {
  return [
    `【商品】${userInput.trim().slice(0, 120)}`,
    `【时长】约 ${duration} 秒电商带货分镜`,
    "【说明】当前为模板引擎脚本；可直接点生成，或重新点智能增强获取 AI 导演版。",
    "",
    "【英文脚本预览】",
    english.slice(0, 500) + (english.length > 500 ? "…" : ""),
  ].join("\n");
}

/**
 * 智能增强：优先 LLM，失败降级规则引擎。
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
        // 线上高峰常见 2–5 分钟；单次 300s，失败直接降级规则引擎不重试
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
 * 将用户修改后的中文分镜同步为英文 Seedance Prompt。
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
            "Keep shot structure and selling points. Output English only — no Chinese, no markdown, no [EN]/[ZH] labels.",
            `Target duration ~${duration}s, aspect ${aspectRatio}. Include lighting/color/music/technical if present in the Chinese draft.`,
          ].join(" "),
        },
        { role: "user", content: chineseScript },
      ],
      { temperature: 0.4, maxTokens: 1600, timeoutMs: 45000, retries: 1 }
    );
    const cleaned = sanitizeLLMOutput(text).replace(/^\[EN\]\s*/i, "").trim();
    if (cleaned.length >= 40 && cleaned.length <= 4000) return cleaned;
  } catch (e) {
    console.warn("[llm-enhancer] 中文→英文同步失败:", e instanceof Error ? e.message : e);
  }
  return null;
}
