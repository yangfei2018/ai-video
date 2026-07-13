import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { videoQueue } from "@/lib/queue";
import { getAvailableModels } from "@/lib/ai/gateway";
import { enhancePrompt } from "@/lib/prompt-enhancer";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body = await req.json();
    const { type, model, prompt: rawPrompt, imageUrl, templateId, duration, aspectRatio, resolution } = body;

    // 电商提示词增强
    const prompt = rawPrompt ? enhancePrompt(rawPrompt) : rawPrompt;

    const models = getAvailableModels();
    const mc = models.find(m => m.id === model);
    if (!mc) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });

    // 管理员：免积分，不扣减
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    const isAdmin = user?.role === "admin";

    if (!isAdmin) {
      const credits = await prisma.userCredits.findUnique({ where: { userId: session.user.id } });
      if (!credits || credits.balance < mc.creditsPerTask) {
        return NextResponse.json({ error: "积分不足" }, { status: 402 });
      }

      const [generation] = await prisma.$transaction([
        prisma.aIGeneration.create({ data: { userId: session.user.id, templateId: templateId || null, type, modelId: model, inputConfig: { model, prompt, imageUrl, duration, aspectRatio, resolution }, creditsCost: mc.creditsPerTask, status: "pending" } }),
        prisma.userCredits.update({ where: { userId: session.user.id }, data: { balance: { decrement: mc.creditsPerTask }, totalSpent: { increment: mc.creditsPerTask } } }),
        prisma.creditTransaction.create({ data: { userId: session.user.id, type: "spend", amount: -mc.creditsPerTask, source: "AI-" + mc.name } }),
      ]);

      await videoQueue.add("generate-video", { generationId: generation.id, type, model, inputConfig: { model, prompt, imageUrl, duration, aspectRatio, resolution } });
      return NextResponse.json({ taskId: generation.id, status: "pending", creditsCost: mc.creditsPerTask });
    }

    // 管理员：不扣积分，直接生成
    const generation = await prisma.aIGeneration.create({
      data: {
        userId: session.user.id,
        templateId: templateId || null,
        type,
        modelId: model,
        inputConfig: { model, prompt, imageUrl, duration, aspectRatio, resolution },
        creditsCost: 0,
        status: "pending",
      },
    });

    await videoQueue.add("generate-video", { generationId: generation.id, type, model, inputConfig: { model, prompt, imageUrl, duration, aspectRatio, resolution } });
    return NextResponse.json({ taskId: generation.id, status: "pending", creditsCost: 0, admin: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "生成失败" }, { status: 500 });
  }
}
