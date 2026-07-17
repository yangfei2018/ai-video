import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { enhancePromptSmart, syncChineseStoryboardToEnglish } from "@/lib/ai/llm-enhancer";

/**
 * mode=enhance（默认）：中文润色稿（覆盖输入框）
 * mode=sync：把当前中文稿译成英文 Seedance Prompt（点生成时调用）
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await req.json();
    const {
      mode = "enhance",
      prompt,
      chineseScript,
      aspectRatio,
      duration,
      resolution,
      category,
      hook,
      hasImage,
    } = body;

    const durationNum =
      typeof duration === "number" ? duration : parseInt(duration) || undefined;

    if (mode === "sync") {
      if (!chineseScript?.trim()) {
        return NextResponse.json({ error: "缺少中文脚本" }, { status: 400 });
      }
      const english = await syncChineseStoryboardToEnglish(chineseScript, {
        aspectRatio,
        duration: durationNum,
      });
      if (!english) {
        return NextResponse.json(
          { error: "中文稿翻译英文失败，请稍后重试" },
          { status: 502 }
        );
      }
      return NextResponse.json({ english, source: "llm" });
    }

    if (!prompt?.trim()) {
      return NextResponse.json({ error: "请先输入商品描述或卖点" }, { status: 400 });
    }

    const result = await enhancePromptSmart(prompt, {
      aspectRatio,
      duration: durationNum,
      resolution,
      category,
      hook,
      hasImage: Boolean(hasImage),
    });

    return NextResponse.json({
      enhancedZh: result.promptZh,
      // 兼容旧字段：现已改为中文单稿
      enhanced: result.promptZh,
      source: result.source,
      fallbackReason: result.fallbackReason,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "增强失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
