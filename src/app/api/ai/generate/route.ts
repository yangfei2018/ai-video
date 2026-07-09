import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { videoQueue } from "@/lib/queue";
import { getAvailableModels } from "@/lib/ai/gateway";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });
    const body = await req.json();
    const { type, model, prompt, imageUrl, templateId, duration, aspectRatio } = body;
    const models = getAvailableModels();
    const mc = models.find(m => m.id === model);
    if (!mc) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });
    const credits = await prisma.userCredits.findUnique({ where: { userId: session.user.id } });
    if (!credits || credits.balance < mc.creditsPerTask) return NextResponse.json({ error: "积分不足" }, { status: 402 });

    const [generation] = await prisma.$transaction([
      prisma.aIGeneration.create({ data: { userId: session.user.id, templateId: templateId || null, type, modelId: model, inputConfig: { model, prompt, imageUrl, duration, aspectRatio }, creditsCost: mc.creditsPerTask, status: "pending" } }),
      prisma.userCredits.update({ where: { userId: session.user.id }, data: { balance: { decrement: mc.creditsPerTask }, totalSpent: { increment: mc.creditsPerTask } } }),
      prisma.creditTransaction.create({ data: { userId: session.user.id, type: "spend", amount: -mc.creditsPerTask, source: "AI-" + mc.name } }),
    ]);

    await videoQueue.add("generate-video", { generationId: generation.id, type, model, inputConfig: { model, prompt, imageUrl, duration, aspectRatio } });
    return NextResponse.json({ taskId: generation.id, status: "pending", creditsCost: mc.creditsPerTask });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "生成失败" }, { status: 500 });
  }
}
