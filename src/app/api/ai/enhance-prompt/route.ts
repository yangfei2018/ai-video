import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { draftSmartPrompt } from "@/lib/prompt-enhancer";
import { enhancePromptSmart, syncChineseStoryboardToEnglish } from "@/lib/ai/llm-enhancer";

/**
 * mode=enhance（默认）：输出中英双稿
 * mode=sync：把用户改过的中文稿同步成英文物料（提交前调用）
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
          { error: "中文稿同步英文失败，请稍后重试或改用英文预览提交" },
          { status: 502 }
        );
      }
      return NextResponse.json({ english, source: "llm" });
    }

    if (!prompt?.trim()) {
      return NextResponse.json({ error: "请先输入商品描述或卖点" }, { status: 400 });
    }

    const draft = draftSmartPrompt(prompt, { aspectRatio, category, hook });
    const result = await enhancePromptSmart(prompt, {
      aspectRatio,
      duration: durationNum,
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
