/**
 * LLM 电商提示词润色
 *
 * 流程（对齐常见电商工具）：
 * 1) 润色：中文商品描述 → 中文分镜/导演稿，覆盖输入框
 * 2) 生成：再把当前中文稿翻译为英文 Seedance Prompt 后提交
 *
 * LLM 未配置或失败时，降级为规则模板中文稿。
 */
import { chatComplete, isLLMConfigured } from "./llm";
import { enhancePrompt, detectCategory, detectHook, type EnhancePromptOptions } from "@/lib/prompt-enhancer";

export interface SmartEnhanceOptions extends EnhancePromptOptions {
  /** 图生视频时为 true：提示 LLM 以首帧图为基础设计运镜 */
  hasImage?: boolean;
}

export interface SmartEnhanceResult {
  /** 中文润色稿（覆盖用户输入框） */
  promptZh: string;
  /** llm = 豆包；rules = 规则引擎降级；raw = 未增强 */
  source: "llm" | "rules" | "raw";
  /** 降级为 rules 时的原因 */
  fallbackReason?: string;
}

const CATEGORY_LABELS_ZH: Record<string, string> = {
  fashion: "服饰鞋包",
  beauty: "美妆护肤",
  electronics: "数码家电",
  food: "食品饮料",
  jewelry: "珠宝配饰",
  default: "通用电商商品",
};

function segmentGuideZh(duration: number): string {
  if (duration <= 6) {
    return `视频约 ${duration} 秒，只写 2 个镜头：【黄金钩子约2秒】【产品展示剩余秒数】。不要硬塞更多场次。`;
  }
  if (duration <= 11) {
    return `视频约 ${duration} 秒，写 3 个镜头：【黄金钩子约2秒】【产品展示约${duration - 4}秒】【收束约2秒】。`;
  }
  return `视频约 ${duration} 秒，写完整 5 个镜头：【黄金钩子约2秒】【产品展示3-5秒】【细节推进3-5秒】【生活场景2-3秒】【收束约2秒】。`;
}

function buildPolishSystemPrompt(opts: SmartEnhanceOptions, duration: number, aspectRatio: string): string {
  return [
    "你是资深 TikTok/抖音电商短视频导演。把商家的商品描述润色成可直接拍摄的中文分镜稿。",
    "",
    "要求：",
    `1. ${segmentGuideZh(duration)}`,
    "2. 只提炼真实卖点，不要编造功能。",
    "3. 每个镜头写清：画面、运镜、要证明的卖点。",
    "4. 全片商品外观一致。",
    opts.hasImage
      ? "5. 以用户上传的产品图为首帧来设计运镜，不要改变商品外观。"
      : "5. 前 2 秒必须有强钩子。",
    `6. 文末用中文写清：灯光、色调、配乐建议、画幅 ${aspectRatio}。`,
    "7. 只输出中文，不要英文，不要 markdown 代码块，不要前言后语。",
    "8. 格式示例：",
    "第0-2秒（黄金钩子）",
    "画面：…",
    "运镜：…",
    "卖点：…",
  ].join("\n");
}

function buildUserMessage(input: string, opts: SmartEnhanceOptions): string {
  const category = opts.category || detectCategory(input);
  const hook = opts.hook || detectHook(input);
  const parts = [
    `商品描述：${input}`,
    `品类：${CATEGORY_LABELS_ZH[category] || CATEGORY_LABELS_ZH.default}`,
    `偏好钩子风格：${hook}`,
  ];
  if (opts.scriptSkeleton?.trim()) {
    parts.push(`可参考的分镜骨架（只改编主体）：\n${opts.scriptSkeleton.trim()}`);
  }
  return parts.join("\n");
}

function sanitizeLLMOutput(text: string): string {
  return text
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/g, "")
    .trim();
}

/** 规则引擎降级：用中文可读稿包一层（仍基于规则英文结构提炼卖点） */
function buildRulesChineseStoryboard(
  userInput: string,
  duration: number,
  options: SmartEnhanceOptions
): string {
  const en = enhancePrompt(userInput, options);
  return [
    `【商品】${userInput.trim().slice(0, 160)}`,
    `【时长】约 ${duration} 秒电商带货分镜（模板润色）`,
    "【说明】当前为规则模板稿；可直接点生成（将自动译成英文投稿），或再次点击 AI 润色。",
    "",
    "【分镜要点】",
    "第0-2秒（黄金钩子）：突出痛点或利益点，快速抓住注意力。",
    `第2-${Math.min(duration, 7)}秒（产品展示）：围绕核心卖点展示商品质感与使用效果。`,
    duration > 8 ? `第${Math.min(duration, 7)}-${duration}秒（收束）：强化记忆点并引导行动。` : "",
    "",
    "【灯光 / 色调 / 配乐】干净商业光、品类适配色调、轻快带货节奏。",
    "",
    "【英文结构参考（生成时会重译，可忽略）】",
    en.slice(0, 400) + (en.length > 400 ? "…" : ""),
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * 中文润色：优先 LLM，失败降级规则引擎。
 */
export async function enhancePromptSmart(
  userInput: string,
  options: SmartEnhanceOptions = {}
): Promise<SmartEnhanceResult> {
  const trimmed = userInput.trim();
  if (!trimmed) return { promptZh: trimmed, source: "raw" };
  if (options.skipEnhance) return { promptZh: trimmed, source: "raw" };

  const duration = options.duration || 10;
  const aspectRatio = options.aspectRatio || "9:16";

  let fallbackReason = "未配置 ARK_API_KEY / SEEDANCE_API_KEY";
  if (isLLMConfigured()) {
    try {
      const text = await chatComplete(
        [
          { role: "system", content: buildPolishSystemPrompt(options, duration, aspectRatio) },
          { role: "user", content: buildUserMessage(trimmed, options) },
        ],
        // 仅中文单稿，通常明显快于中英双稿；超时仍给足高峰余量
        { temperature: 0.7, maxTokens: 1800, timeoutMs: 120000, retries: 0 }
      );
      const zh = sanitizeLLMOutput(text)
        .replace(/^\[(?:ZH|中文)\]\s*/i, "")
        .replace(/^\[EN\][\s\S]*?(?=\[(?:ZH|中文)\]|$)/i, "")
        .trim();
      if (zh.length >= 40 && zh.length <= 4000) {
        return { promptZh: zh, source: "llm" };
      }
      fallbackReason = `LLM 输出长度异常（${zh.length} 字符）`;
    } catch (e) {
      fallbackReason = e instanceof Error ? e.message : String(e);
    }
    console.warn("[llm-enhancer] 中文润色失败，降级规则引擎:", fallbackReason);
  } else {
    console.warn("[llm-enhancer]", fallbackReason);
  }

  return {
    promptZh: buildRulesChineseStoryboard(trimmed, duration, options),
    source: "rules",
    fallbackReason,
  };
}

/**
 * 将用户中文分镜/润色稿同步为英文 Seedance Prompt（点「生成」时调用）。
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
      { temperature: 0.4, maxTokens: 1600, timeoutMs: 60000, retries: 0 }
    );
    const cleaned = sanitizeLLMOutput(text).replace(/^\[EN\]\s*/i, "").trim();
    if (cleaned.length >= 40 && cleaned.length <= 4000) return cleaned;
  } catch (e) {
    console.warn("[llm-enhancer] 中文→英文同步失败:", e instanceof Error ? e.message : e);
  }
  return null;
}
