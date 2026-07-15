/**
 * 电商图片提示词润色（非分镜）
 * 复用豆包 LLM；失败时返回规则增强稿。
 */
import { chatComplete, isLLMConfigured } from "./llm";

export interface EnhanceImagePromptOptions {
  aspectRatio?: string;
  category?: string;
  hasImage?: boolean;
}

function ruleEnhance(prompt: string, opts: EnhanceImagePromptOptions): string {
  const ratio = opts.aspectRatio || "9:16";
  const mode = opts.hasImage ? "基于参考图保持主体一致并优化构图" : "电商主图/详情场景";
  return [
    prompt.trim(),
    `构图：${ratio}，主体居中，留白干净，适合${mode}`,
    "光影：柔和商业棚拍光，高对比但不刺眼，突出材质与质感",
    "风格：真实商品摄影，色彩通透，背景简洁无杂乱文字水印",
    "禁止：变形肢体、乱码文字、多余 logo、低清晰度",
  ].join("。");
}

export async function enhanceImagePrompt(
  prompt: string,
  opts: EnhanceImagePromptOptions = {}
): Promise<{ prompt: string; source: "llm" | "rule" }> {
  const trimmed = prompt.trim();
  if (!trimmed) throw new Error("提示词不能为空");

  if (!isLLMConfigured()) {
    return { prompt: ruleEnhance(trimmed, opts), source: "rule" };
  }

  try {
    const system = `你是电商视觉提示词专家。把用户简短描述改写成适合 AI 文生图/图生图的中文提示词。
要求：
1. 保留商品核心卖点与品类，补充材质、光影、构图、背景
2. 不要写分镜、镜头运动、时长
3. 不要加引号或 markdown
4. 输出一段连贯中文，120–280 字
5. 比例倾向：${opts.aspectRatio || "9:16"}
${opts.hasImage ? "6. 用户会提供参考图，强调保持主体一致、优化细节与光影" : ""}
${opts.category ? `7. 类目：${opts.category}` : ""}`;

    const out = await chatComplete(
      [
        { role: "system", content: system },
        { role: "user", content: trimmed },
      ],
      { temperature: 0.6, maxTokens: 512, timeoutMs: 60000 }
    );
    const cleaned = out.trim().replace(/^["'「]|["'」]$/g, "");
    if (cleaned.length < 10) throw new Error("LLM 输出过短");
    return { prompt: cleaned, source: "llm" };
  } catch {
    return { prompt: ruleEnhance(trimmed, opts), source: "rule" };
  }
}
