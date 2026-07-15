import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { videoQueue } from "@/lib/queue";
import { getAvailableModels } from "@/lib/ai/gateway";
import { enhancePromptSmart } from "@/lib/ai/llm-enhancer";
import { assertPublicImageUrl } from "@/lib/oss";
import { resolveGenerationParams } from "@/lib/ai/seedance-config";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body = await req.json();
    const {
      type,
      model: rawModel,
      prompt: rawPrompt,
      imageUrl,
      templateId,
      duration,
      aspectRatio,
      resolution,
      videoMode,
      category,
      hook,
      scriptSkeleton,
      skipEnhance,
    } = body;

    if (type === "image2video") {
      try {
        assertPublicImageUrl(imageUrl);
      } catch (e: unknown) {
        return NextResponse.json(
          { error: e instanceof Error ? e.message : "图片地址无效" },
          { status: 400 }
        );
      }
    }

    const resolved = resolveGenerationParams({
      model: rawModel,
      videoMode,
      duration,
      resolution,
      aspectRatio,
    });

    // 模板携带精品分镜骨架：body 未显式传 scriptSkeleton 时从模板 config 读取
    let effectiveSkeleton: string | undefined = scriptSkeleton;
    if (!effectiveSkeleton && templateId) {
      const tpl = await prisma.template.findFirst({ where: { id: templateId, isActive: true } });
      const tplConfig = (tpl?.config || {}) as Record<string, unknown>;
      if (typeof tplConfig.scriptSkeleton === "string") effectiveSkeleton = tplConfig.scriptSkeleton;
    }

    const prompt = rawPrompt
      ? (
          await enhancePromptSmart(rawPrompt, {
            aspectRatio: resolved.aspectRatio,
            duration: resolved.duration,
            resolution: resolved.resolution,
            category,
            hook,
            scriptSkeleton: effectiveSkeleton,
            skipEnhance: Boolean(skipEnhance),
            hasImage: type === "image2video" && Boolean(imageUrl),
          })
        ).prompt
      : rawPrompt;

    const models = getAvailableModels();
    const mc = models.find((m) => m.id === resolved.model) || models.find((m) => m.id === rawModel);
    if (!mc) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });

    const inputConfig = {
      model: resolved.model,
      prompt,
      imageUrl,
      duration: resolved.duration,
      aspectRatio: resolved.aspectRatio,
      resolution: resolved.resolution,
      videoMode: resolved.videoMode,
      watermark: false,
    };

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    const isAdmin = user?.role === "admin";

    if (!isAdmin) {
      const credits = await prisma.userCredits.findUnique({ where: { userId: session.user.id } });
      if (!credits || credits.balance < mc.creditsPerTask) {
        return NextResponse.json({ error: "积分不足" }, { status: 402 });
      }

      // 先创建生成记录，拿到 ID 后再关联消费记录
      const generation = await prisma.aIGeneration.create({
        data: {
          userId: session.user.id,
          templateId: templateId || null,
          type,
          modelId: resolved.model,
          inputConfig,
          creditsCost: mc.creditsPerTask,
          status: "pending",
        },
      });

      await prisma.$transaction([
        prisma.userCredits.update({
          where: { userId: session.user.id },
          data: { balance: { decrement: mc.creditsPerTask }, totalSpent: { increment: mc.creditsPerTask } },
        }),
        prisma.creditTransaction.create({
          data: {
            userId: session.user.id,
            type: "spend",
            amount: -mc.creditsPerTask,
            source: "AI-" + mc.name,
            referenceId: generation.id,
          },
        }),
      ]);

      await videoQueue.add("generate-video", { generationId: generation.id, type, model: resolved.model, inputConfig });
      return NextResponse.json({ taskId: generation.id, status: "pending", creditsCost: mc.creditsPerTask });
    }

    const generation = await prisma.aIGeneration.create({
      data: {
        userId: session.user.id,
        templateId: templateId || null,
        type,
        modelId: resolved.model,
        inputConfig,
        creditsCost: 0,
        status: "pending",
      },
    });

    await videoQueue.add("generate-video", { generationId: generation.id, type, model: resolved.model, inputConfig });
    return NextResponse.json({ taskId: generation.id, status: "pending", creditsCost: 0, admin: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "生成失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
