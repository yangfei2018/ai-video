import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { draftSmartPrompt } from "@/lib/prompt-enhancer";
import { enhancePromptSmart } from "@/lib/ai/llm-enhancer";

/** 智能生成：预览增强后的电商 Prompt，不扣积分 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await req.json();
    const { prompt, aspectRatio, duration, resolution, category, hook, hasImage } = body;
    if (!prompt?.trim()) {
      return NextResponse.json({ error: "请先输入商品描述或卖点" }, { status: 400 });
    }

    const draft = draftSmartPrompt(prompt, { aspectRatio, category, hook });
    const result = await enhancePromptSmart(prompt, {
      aspectRatio,
      duration: typeof duration === "number" ? duration : parseInt(duration) || undefined,
      resolution,
      category,
      hook,
      hasImage: Boolean(hasImage),
    });

    return NextResponse.json({
      draft,
      enhanced: result.prompt,
      enhancedZh: result.promptZh || null,
      source: result.source,
      fallbackReason: result.fallbackReason,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "增强失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
