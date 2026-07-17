/**
 * LLM 电商提示词润色
 *
 * 中文润色：快速、保留原文内容，仅结构化。
 * 英文提交：生成 API 内部静默翻译，用户无感知。
 */
import { chatComplete, isLLMConfigured } from "./llm";
import { enhancePrompt, detectCategory, detectHook, type EnhancePromptOptions } from "@/lib/prompt-enhancer";

export interface SmartEnhanceOptions extends EnhancePromptOptions {
  hasImage?: boolean;
}

export interface SmartEnhanceResult {
  prompt: string;
  source: "llm" | "rules" | "raw";
  fallbackReason?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  fashion: "服饰鞋包",
  beauty: "美妆护肤",
  electronics: "数码家电",
  food: "食品饮料",
  jewelry: "珠宝配饰",
  default: "通用电商商品",
};

function buildPolishPrompt(opts: SmartEnhanceOptions): string {
  const lines = [
    "你是电商文案优化助手。请保留用户原文的全部核心信息（商品名、卖点、细节），只做以下润色：",
    "1. 调整语句更流畅，不改变原意。",
    "2. 适当补充分镜建议（镜头顺序、运镜、光影），但不要删除用户的任何卖点描述。",
    "3. 输出纯中文，不要英文，不要 markdown。",
  ];
  if (opts.hasImage) {
    lines.push("4. 用户会上传产品图作为首帧，请基于产品图设计开场运镜。");
  }
  return lines.join("\n");
}

function sanitizeLLMOutput(text: string): string {
  return text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/g, "").trim();
}

/**
 * 中文润色：快速、保留原文。
 */
export async function enhancePromptSmart(
  userInput: string,
  options: SmartEnhanceOptions = {}
): Promise<SmartEnhanceResult> {
  const trimmed = userInput.trim();
  if (!trimmed) return { prompt: trimmed, source: "raw" };
  if (options.skipEnhance) return { prompt: trimmed, source: "raw" };

  let fallbackReason = "未配置 ARK_API_KEY / SEEDANCE_API_KEY";
  if (isLLMConfigured()) {
    try {
      const text = await chatComplete(
        [
          { role: "system", content: buildPolishPrompt(options) },
          { role: "user", content: trimmed },
        ],
        { temperature: 0.7, maxTokens: 1800, timeoutMs: 180000, retries: 0 }
      );
      const zh = sanitizeLLMOutput(text);
      if (zh.length >= 20 && zh.length <= 4000) {
        return { prompt: zh, source: "llm" };
      }
      fallbackReason = `LLM 输出长度异常（${zh.length} 字符）`;
    } catch (e) {
      fallbackReason = e instanceof Error ? e.message : String(e);
    }
    console.warn("[llm-enhancer] 润色失败，降级:", fallbackReason);
  }

  return { prompt: trimmed, source: "rules", fallbackReason };
}

/**
 * 静默翻译：中文→英文 Seedance Prompt（生成 API 内部调用）。
 */
export async function translateToEnglish(
  chineseText: string,
  opts: { aspectRatio?: string; duration?: number } = {}
): Promise<string | null> {
  if (!isLLMConfigured()) return null;
  const aspectRatio = opts.aspectRatio || "9:16";
  const duration = opts.duration || 10;
  try {
    const text = await chatComplete(
      [
        {
          role: "system",
          content: [
            "Convert this Chinese e-commerce video script into ONE English Seedance generation prompt.",
            "Keep ALL product details, selling points, and shot structure.",
            "Add concrete camera moves (dolly-in, macro push-in, 360 orbit...).",
            `Include lighting, color grade, music suggestions, and technical line (${aspectRatio}, ${duration}s).`,
            "Output English only — no Chinese, no markdown, no extra commentary.",
          ].join(" "),
        },
        { role: "user", content: chineseText },
      ],
      { temperature: 0.4, maxTokens: 2000, timeoutMs: 120000, retries: 0 }
    );
    const cleaned = sanitizeLLMOutput(text).replace(/^\[EN\]\s*/i, "").trim();
    if (cleaned.length >= 40) return cleaned;
  } catch (e) {
    console.warn("[llm-enhancer] 静默翻译失败:", e instanceof Error ? e.message : e);
  }
  return null;
}
