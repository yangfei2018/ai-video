/**
 * LLM 电商提示词润色
 *
 * 对齐常见电商工具（如沃创）：轻度润色，保留原结构/英文口播/约束条件，
 * 不做「导演重写」。输出短 → 通常几十秒内完成。
 *
 * 生成投稿已改为原文直投；translateToEnglish 仅保留给可选 sync 接口。
 */
import { chatComplete, isLLMConfigured } from "./llm";
import type { EnhancePromptOptions } from "@/lib/prompt-enhancer";

export interface SmartEnhanceOptions extends EnhancePromptOptions {
  hasImage?: boolean;
}

export interface SmartEnhanceResult {
  prompt: string;
  source: "llm" | "rules" | "raw";
  fallbackReason?: string;
}

/** 已是分镜稿：几乎只通顺，禁止重写结构 */
function looksLikeStoryboard(text: string): boolean {
  return /第\s*\d+|画面描述|口播|强制约束|OPENING HOOK|PRODUCT SHOWCASE/i.test(text);
}

function buildPolishSystemPrompt(opts: SmartEnhanceOptions, storyboard: boolean): string {
  if (storyboard) {
    return [
      "你是电商视频提示词润色助手。用户已写好分镜，请做「轻度润色」，不要重写成导演散文。",
      "",
      "必须遵守：",
      "1. 保留原有结构与标题（如 第0-3秒、画面描述、口播文案、强制约束条件）。",
      "2. 英文口播原文必须原样保留（引号内英文一个字都不要改、不要删、不要译成中文替代）。",
      "3. 「中文意思」可微调通顺，但不得改变含义。",
      "4. 强制约束条件必须全部保留；可合并重复条目、微调措辞，不得删减要点。",
      "5. 只允许：通顺语句、去重复、轻微补全模糊处；禁止新增大段灯光/运镜/仓库散文开场。",
      "6. 输出总长度控制在原文的 70%～130% 之间。",
      "7. 直接输出润色后的全文，不要前言后语，不要 markdown 代码块。",
      opts.hasImage
        ? "8. 若原文已写产品外形/参考图约束，保留即可，不要另起大段「首帧产品图运镜」。"
        : "8. 不要编造原文没有的人物、场景或卖点。",
    ].join("\n");
  }

  return [
    "你是电商视频提示词润色助手。把简短商品描述整理成清晰可读的中文分镜草稿。",
    "",
    "要求：",
    "1. 保留全部真实卖点，不要编造功能。",
    "2. 结构简洁：按镜头分段（黄金钩子 / 产品展示 / 收束），每段写画面描述；若需要口播再写英文口播+中文意思。",
    "3. 不要写成长篇导演散文；总长度控制在 800 字以内。",
    "4. 直接输出正文，不要前言后语，不要 markdown。",
    opts.hasImage ? "5. 可一句带过「以产品图为首帧」，不要展开大段推镜描写。" : "5. 前 2 秒要有钩子。",
  ].join("\n");
}

function sanitizeLLMOutput(text: string): string {
  return text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/g, "").trim();
}

/**
 * 中文润色：优先 LLM 轻改；失败则原样返回（不做重写降级）。
 */
export async function enhancePromptSmart(
  userInput: string,
  options: SmartEnhanceOptions = {}
): Promise<SmartEnhanceResult> {
  const trimmed = userInput.trim();
  if (!trimmed) return { prompt: trimmed, source: "raw" };
  if (options.skipEnhance) return { prompt: trimmed, source: "raw" };

  const storyboard = looksLikeStoryboard(trimmed);
  // 输出与原文同量级；按字符粗估 token，避免给太大 max_tokens 鼓励注水
  const maxTokens = Math.min(2200, Math.max(600, Math.ceil(trimmed.length * 0.9) + 200));

  let fallbackReason = "未配置 ARK_API_KEY / SEEDANCE_API_KEY";
  if (isLLMConfigured()) {
    try {
      const text = await chatComplete(
        [
          { role: "system", content: buildPolishSystemPrompt(options, storyboard) },
          { role: "user", content: trimmed },
        ],
        {
          temperature: storyboard ? 0.25 : 0.5,
          maxTokens,
          // 轻量润色目标几十秒；给 75s 高峰余量，超时则原样返回
          timeoutMs: 75_000,
          retries: 0,
        }
      );
      const zh = sanitizeLLMOutput(text);
      if (zh.length >= 20 && zh.length <= 5000) {
        // 分镜稿若被模型砍得过狠或注水过多，回退原文更安全
        if (storyboard) {
          const ratio = zh.length / trimmed.length;
          if (ratio < 0.5 || ratio > 1.6) {
            console.warn(
              `[llm-enhancer] 润色长度异常 ratio=${ratio.toFixed(2)}，回退原文`
            );
            return { prompt: trimmed, source: "rules", fallbackReason: "润色长度偏离过大，已保留原文" };
          }
        }
        return { prompt: zh, source: "llm" };
      }
      fallbackReason = `LLM 输出长度异常（${zh.length} 字符）`;
    } catch (e) {
      fallbackReason = e instanceof Error ? e.message : String(e);
    }
    console.warn("[llm-enhancer] 润色失败，回退原文:", fallbackReason);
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
            "Keep ALL product details, selling points, shot structure, English VO lines, and hard constraints.",
            "If English VO already exists, keep it verbatim.",
            `Include lighting/color/music/technical only if present or briefly needed (${aspectRatio}, ${duration}s).`,
            "Output English only — no Chinese, no markdown, no extra commentary.",
          ].join(" "),
        },
        { role: "user", content: chineseText },
      ],
      { temperature: 0.3, maxTokens: 2000, timeoutMs: 90_000, retries: 0 }
    );
    const cleaned = sanitizeLLMOutput(text).replace(/^\[EN\]\s*/i, "").trim();
    if (cleaned.length >= 40) return cleaned;
  } catch (e) {
    console.warn("[llm-enhancer] 静默翻译失败:", e instanceof Error ? e.message : e);
  }
  return null;
}
