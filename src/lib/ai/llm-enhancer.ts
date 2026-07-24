/**
 * LLM 电商提示词润色 / 导演重写
 *
 * - enhance（默认）：轻度润色，保留原结构/英文口播/约束，不做导演重写
 * - director：带货黄金结构重写（图片1锁定 + 0–3/3–10/10–15 + 强制约束）
 *
 * 生成投稿仍为原文直投；translateToEnglish 仅保留给可选 sync 接口。
 */
import { chatComplete, isLLMConfigured } from "./llm";
import type { EnhancePromptOptions } from "@/lib/prompt-enhancer";

export type EnhanceMode = "enhance" | "director";

export interface SmartEnhanceOptions extends EnhancePromptOptions {
  hasImage?: boolean;
  /** enhance=轻润色；director=带货导演重写 */
  enhanceMode?: EnhanceMode;
}

export interface SmartEnhanceResult {
  prompt: string;
  source: "llm" | "rules" | "raw";
  fallbackReason?: string;
  enhanceMode?: EnhanceMode;
}

/** 已是分镜稿：几乎只通顺，禁止重写结构 */
function looksLikeStoryboard(text: string): boolean {
  return /第\s*\d+|画面描述|口播|强制约束|OPENING HOOK|PRODUCT SHOWCASE/i.test(text);
}

function buildDirectorSystemPrompt(opts: SmartEnhanceOptions): string {
  const duration = opts.duration || 15;
  const ratio = opts.aspectRatio || "9:16";
  return [
    "你是 TikTok/短视频带货导演。请把用户输入重写成「一条」可直接投稿 Seedance 的中文导演稿。",
    "这是「导演重写」档：允许重组结构，但禁止编造原文没有的卖点、功效、价格。",
    "",
    "必须输出以下章节（中文，不要 markdown 代码块，不要前言后语）：",
    "【成片目标】内容类型 + 竖屏比例 + 时长义务（3秒抓停留、卖点可视化、收尾转化）",
    "【商品主体】" +
      (opts.hasImage
        ? "强制写明：全片主商品以「图片1」为准（商品主外形），外形/颜色/材质/logo/包装全程一致"
        : "写明商品名称与外观要点；若无图勿编造细节"),
    "【创意执行】钩子类型 + 场景灯光（一句话）",
    "【分镜导演稿】严格按秒分段：",
    `  · 第 0–3 秒：钩子（痛点反转/视觉冲击/种草/演示择一，贴合原文）`,
    `  · 第 3–10 秒：最多 3 个卖点，每个卖点对应可视化镜头`,
    `  · 第 10–${duration} 秒：产品定格 + 轻微呼吸动效 + CTA 暗示（勿出价格牌）`,
    "【强制约束】必须包含负面语义（写成正面禁令，不要单独英文 negative_prompt）：",
    "  禁止产品变形、logo扭曲、材质失真、多余人物/道具抢镜、画面闪烁、手部畸形、画面畸变；",
    "  禁止标题卡/贴纸字/价签/二维码；运镜优先缓慢环绕/平移/推进。",
    "",
    `技术画幅默认 ${ratio}，总时长约 ${duration} 秒。总长度控制在 600～1200 字。`,
    "若原文已有英文口播，英文引号内容必须原样保留。",
    "直接输出全文。",
  ].join("\n");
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
 * 中文润色或导演重写：优先 LLM；失败则原样返回（轻润色）或提示重试（导演档）。
 */
export async function enhancePromptSmart(
  userInput: string,
  options: SmartEnhanceOptions = {}
): Promise<SmartEnhanceResult> {
  const trimmed = userInput.trim();
  const enhanceMode: EnhanceMode = options.enhanceMode === "director" ? "director" : "enhance";
  if (!trimmed) return { prompt: trimmed, source: "raw", enhanceMode };
  if (options.skipEnhance) return { prompt: trimmed, source: "raw", enhanceMode };

  const isDirector = enhanceMode === "director";
  const storyboard = !isDirector && looksLikeStoryboard(trimmed);
  const maxTokens = isDirector
    ? Math.min(2800, Math.max(900, Math.ceil(trimmed.length * 1.2) + 400))
    : Math.min(2200, Math.max(600, Math.ceil(trimmed.length * 0.9) + 200));

  let fallbackReason = "未配置 ARK_API_KEY / SEEDANCE_API_KEY";
  if (isLLMConfigured()) {
    try {
      const system = isDirector
        ? buildDirectorSystemPrompt(options)
        : buildPolishSystemPrompt(options, storyboard);
      const text = await chatComplete(
        [
          { role: "system", content: system },
          { role: "user", content: trimmed },
        ],
        {
          temperature: isDirector ? 0.45 : storyboard ? 0.25 : 0.5,
          maxTokens,
          timeoutMs: 180_000,
          retries: 0,
        }
      );
      const zh = sanitizeLLMOutput(text);
      const maxLen = isDirector ? 6000 : 5000;
      if (zh.length >= 20 && zh.length <= maxLen) {
        if (storyboard) {
          const ratio = zh.length / trimmed.length;
          if (ratio < 0.5 || ratio > 1.6) {
            console.warn(
              `[llm-enhancer] 润色长度异常 ratio=${ratio.toFixed(2)}，回退原文`
            );
            return {
              prompt: trimmed,
              source: "rules",
              fallbackReason: "润色长度偏离过大，已保留原文",
              enhanceMode,
            };
          }
        }
        if (isDirector && optsHasWeakDirector(zh, options.hasImage)) {
          console.warn("[llm-enhancer] 导演稿缺少关键段落，仍返回模型输出供用户改");
        }
        return { prompt: zh, source: "llm", enhanceMode };
      }
      fallbackReason = `LLM 输出长度异常（${zh.length} 字符）`;
    } catch (e) {
      fallbackReason = e instanceof Error ? e.message : String(e);
    }
    console.warn("[llm-enhancer] 润色/导演重写失败，回退原文:", fallbackReason);
  }

  return { prompt: trimmed, source: "rules", fallbackReason, enhanceMode };
}

function optsHasWeakDirector(text: string, hasImage?: boolean): boolean {
  const missingStructure = !/第\s*0\s*[-–—]\s*3|0-3\s*秒/.test(text);
  const missingLock = Boolean(hasImage) && !/图片\s*1|参考图/.test(text);
  const missingConstraint = !/强制约束|禁止/.test(text);
  return missingStructure || missingLock || missingConstraint;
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
