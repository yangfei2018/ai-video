/**
 * LLM 电商导演提示词增强
 *
 * 用豆包大模型把中文商品描述改写为英文分镜 Prompt（真正的卖点提炼 + 镜头设计 + 翻译）。
 * LLM 未配置或调用失败时，自动降级为规则模板引擎（prompt-enhancer.ts）。
 */
import { chatComplete, isLLMConfigured } from "./llm";
import { enhancePrompt, detectCategory, detectHook, type EnhancePromptOptions } from "@/lib/prompt-enhancer";

export interface SmartEnhanceOptions extends EnhancePromptOptions {
  /** 图生视频时为 true：提示 LLM 以首帧图为基础设计运镜 */
  hasImage?: boolean;
}

export interface SmartEnhanceResult {
  prompt: string;
  /** 中文翻译（仅 source=llm 时有值），用于前端预览 */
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
    "You are a senior TikTok e-commerce ad director. Convert the user's product description (usually Chinese) into ONE production-ready English video-generation prompt for an AI video model.",
    "",
    "Rules:",
    `1. ${segmentGuide(duration)}`,
    "2. Extract the real selling points from the description and design each shot to visually prove them (macro texture, in-use demo, before/after, etc.). Do not invent features the user did not mention.",
    "3. Describe concrete camera movements (dolly-in, 360 orbit, macro push-in, whip pan...), lighting setup and color grade appropriate for the product category.",
    "4. The SAME product must appear in every shot. Emphasize subject consistency.",
    opts.hasImage
      ? "5. The model will animate from a provided product photo as the first frame. Design motion that starts from that static photo; never describe a different product or change its appearance."
      : "5. Open with a scroll-stopping hook in the first 2 seconds.",
    `6. End with these style lines: [LIGHTING] ..., [COLOR GRADE] ..., [MUSIC] ..., then a final line: "Technical: ${aspectRatio} format, 24fps cinematic, same product across all scenes, smooth camera movements, no jump cuts."`,
    "7. Output in TWO sections with NO markdown headers. First section starts with [EN] on its own line, then the full English prompt. Second section starts with [中文] on its own line, then a faithful Chinese translation (keep ALL camera movement terms and technical terms in their original English within the Chinese text). Do not add any other text before [EN] or after the Chinese section.",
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
      `A proven storyboard skeleton is provided below. Keep its shot structure and pacing, only adapt the subject/details to this product:\n${opts.scriptSkeleton.trim()}`
    );
  }
  return parts.join("\n");
}

function sanitizeLLMOutput(text: string): string {
  return text
    .replace(/^```[a-z]*\n?/i, "")
    .replace(/\n?```$/, "")
    .trim();
}

/**
 * 从 LLM 响应中提取英文和中文两部分。
 * 格式: [EN]\n...english...\n[中文]\n...chinese...
 */
function parseBilingualOutput(text: string): { en: string; zh?: string } {
  const sanitized = sanitizeLLMOutput(text);

  // 尝试按 [EN] / [中文] 分割
  const enMatch = sanitized.match(/\[EN\]\s*\n([\s\S]*?)(?:\n\[中文\]|$)/i);
  const zhMatch = sanitized.match(/\[中文\]\s*\n([\s\S]*?)$/i);

  if (enMatch?.[1]?.trim()) {
    const en = enMatch[1].trim();
    const zh = zhMatch?.[1]?.trim() || undefined;
    return { en, zh };
  }

  // 回退：没有标记时整段当作英文
  return { en: sanitized };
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
        { temperature: 0.7, maxTokens: 2400, timeoutMs: 60000, retries: 1 }
      );
      const { en, zh } = parseBilingualOutput(text);
      if (en.length >= 50 && en.length <= 4000) {
        return { prompt: en, promptZh: zh, source: "llm" };
      }
      fallbackReason = `LLM 输出长度异常（${en.length} 字符）`;
    } catch (e) {
      fallbackReason = e instanceof Error ? e.message : String(e);
    }
    console.warn("[llm-enhancer] LLM 增强失败，降级规则引擎:", fallbackReason);
  } else {
    console.warn("[llm-enhancer]", fallbackReason);
  }

  return { prompt: enhancePrompt(trimmed, options), source: "rules", fallbackReason };
}
