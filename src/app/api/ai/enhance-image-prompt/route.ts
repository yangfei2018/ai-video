import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { enhanceImagePrompt } from "@/lib/ai/image-prompt-enhancer";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await req.json();
    const { prompt, aspectRatio, category, hasImage } = body;
    if (!prompt?.trim()) {
      return NextResponse.json({ error: "请填写提示词" }, { status: 400 });
    }

    const result = await enhanceImagePrompt(String(prompt), {
      aspectRatio,
      category,
      hasImage: Boolean(hasImage),
    });

    return NextResponse.json({
      prompt: result.prompt,
      source: result.source,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "润色失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
