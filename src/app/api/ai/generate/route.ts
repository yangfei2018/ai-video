import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { imageQueue, videoQueue } from "@/lib/queue";
import { getAvailableModels } from "@/lib/ai/gateway";
import { assertPublicImageUrl } from "@/lib/oss";
import { resolveGenerationParams, MAX_REFERENCE_IMAGES, normalizeImageUrls } from "@/lib/ai/seedance-config";
import { resolveImageParams } from "@/lib/ai/seedream-config";
import { calcVideoCredits, normalizeVideoDuration, normalizeVideoResolution } from "@/lib/ai/video-credits";
import type { AIType } from "@/types";

const IMAGE_TYPES = new Set<AIType>(["text2image", "image2image"]);
const VIDEO_TYPES = new Set<AIType>(["text2video", "image2video"]);

async function createAndEnqueue(opts: {
  userId: string;
  templateId?: string | null;
  type: string;
  modelId: string | null;
  inputConfig: Record<string, unknown>;
  creditsCost: number;
  isAdmin: boolean;
  mcName: string;
}) {
  const { userId, templateId, type, modelId, inputConfig, creditsCost, isAdmin, mcName } = opts;
  const isImage = IMAGE_TYPES.has(type as AIType);

  if (!isAdmin) {
    const credits = await prisma.userCredits.findUnique({ where: { userId } });
    if (!credits || credits.balance < creditsCost) {
      return { error: NextResponse.json({ error: "积分不足" }, { status: 402 }) };
    }

    const generation = await prisma.aIGeneration.create({
      data: {
        userId,
        templateId: templateId || null,
        type,
        modelId: modelId || null,
        inputConfig: inputConfig as any,
        creditsCost,
        status: "pending",
      },
    });

    await prisma.$transaction([
      prisma.userCredits.update({
        where: { userId },
        data: { balance: { decrement: creditsCost }, totalSpent: { increment: creditsCost } },
      }),
      prisma.creditTransaction.create({
        data: {
          userId,
          type: "spend",
          amount: -creditsCost,
          source: "AI-" + mcName,
          referenceId: generation.id,
        },
      }),
    ]);

    const queueModel = (inputConfig.model as string) || modelId || "";
    if (isImage) {
      await imageQueue.add("generate-image", {
        generationId: generation.id,
        type,
        model: queueModel,
        inputConfig,
      });
    } else {
      await videoQueue.add("generate-video", {
        generationId: generation.id,
        type,
        model: queueModel,
        inputConfig,
      });
    }

    return {
      response: NextResponse.json({
        taskId: generation.id,
        status: "pending",
        creditsCost,
      }),
    };
  }

  const generation = await prisma.aIGeneration.create({
    data: {
      userId,
      templateId: templateId || null,
      type,
      modelId: modelId || null,
      inputConfig: inputConfig as any,
      creditsCost: 0,
      status: "pending",
    },
  });

  const queueModel = (inputConfig.model as string) || modelId || "";
  if (isImage) {
    await imageQueue.add("generate-image", {
      generationId: generation.id,
      type,
      model: queueModel,
      inputConfig,
    });
  } else {
    await videoQueue.add("generate-video", {
      generationId: generation.id,
      type,
      model: queueModel,
      inputConfig,
    });
  }

  return {
    response: NextResponse.json({
      taskId: generation.id,
      status: "pending",
      creditsCost: 0,
      admin: true,
    }),
  };
}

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
      imageUrls: rawImageUrls,
      templateId,
      duration,
      aspectRatio,
      resolution,
      videoMode,
      size,
      n,
    } = body;

    if (!type || (!IMAGE_TYPES.has(type) && !VIDEO_TYPES.has(type))) {
      return NextResponse.json({ error: "不支持的生成类型" }, { status: 400 });
    }

    let isAdmin = false;
    let watermark = true;
    if (process.env.NODE_ENV === "development") {
      const { findDevUserById } = await import("@/lib/dev-store");
      const du = findDevUserById(session.user.id);
      isAdmin = du?.role === "admin";
      watermark = !(du?.removeAiWatermark ?? false);
    } else {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true, removeAiWatermark: true },
      });
      isAdmin = user?.role === "admin";
      watermark = !user?.removeAiWatermark;
    }

    // ── 图片分支 ──
    if (IMAGE_TYPES.has(type)) {
      if (!rawPrompt?.trim()) {
        return NextResponse.json({ error: "请填写提示词" }, { status: 400 });
      }
      if (type === "image2image") {
        try {
          assertPublicImageUrl(imageUrl);
        } catch (e: unknown) {
          return NextResponse.json(
            { error: e instanceof Error ? e.message : "图片地址无效" },
            { status: 400 }
          );
        }
      }

      const resolved = resolveImageParams({
        model: rawModel || "seedream-4.0",
        aspectRatio,
        size,
        n,
      });

      const models = getAvailableModels(["text2image", "image2image"]);
      const mc =
        models.find((m) => m.id === resolved.model) || models.find((m) => m.id === rawModel);
      if (!mc) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });
      if (!mc.types.includes(type)) {
        return NextResponse.json({ error: "该模型不支持此生成类型" }, { status: 400 });
      }

      // 多图按条数计费：基础积分 × n
      const creditsCost = mc.creditsPerTask * resolved.n;

      const inputConfig = {
        model: resolved.model,
        prompt: String(rawPrompt).trim(),
        imageUrl: type === "image2image" ? imageUrl : undefined,
        aspectRatio: resolved.aspectRatio,
        size: resolved.size,
        sizeTier: resolved.sizeTier,
        n: resolved.n,
        watermark,
      };

      const result = await createAndEnqueue({
        userId: session.user.id,
        templateId,
        type,
        // 模型写在 inputConfig.model；避免 AIModel 表无对应行导致 FK 失败
        modelId: null,
        inputConfig,
        creditsCost,
        isAdmin: Boolean(isAdmin),
        mcName: mc.name,
      });
      if (result.error) return result.error;
      return result.response!;
    }

    // ── 视频分支（原逻辑） ──
    const videoImageUrls = normalizeImageUrls({ imageUrl, imageUrls: rawImageUrls });
    if (type === "image2video") {
      if (videoImageUrls.length === 0) {
        return NextResponse.json({ error: "请上传素材图片" }, { status: 400 });
      }
      if (videoImageUrls.length > MAX_REFERENCE_IMAGES) {
        return NextResponse.json(
          { error: `参考图最多 ${MAX_REFERENCE_IMAGES} 张` },
          { status: 400 }
        );
      }
      try {
        for (const url of videoImageUrls) assertPublicImageUrl(url);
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
      duration: normalizeVideoDuration(duration),
      resolution: normalizeVideoResolution(resolution),
      aspectRatio,
    });

    if (videoImageUrls.length > 1 && !resolved.model.startsWith("seedance-2")) {
      return NextResponse.json(
        { error: "多图参考仅 Seedance 2.0 系列支持，请改选 2.0 或只上传一张图" },
        { status: 400 }
      );
    }

    // 投稿保留用户原文（中/英均可），不再静默英译，也不再套英文规则模板
    const finalPrompt = rawPrompt ? String(rawPrompt).trim() : rawPrompt;

    const models = getAvailableModels(["text2video", "image2video"]);
    const mc = models.find((m) => m.id === resolved.model) || models.find((m) => m.id === rawModel);
    if (!mc) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });

    const creditsCost = calcVideoCredits({
      model: resolved.model,
      resolution: resolved.resolution,
      duration: resolved.duration,
    });

    const inputConfig = {
      model: resolved.model,
      prompt: finalPrompt,
      // 兼容旧字段：首图仍写 imageUrl；全量写入 imageUrls
      imageUrl: videoImageUrls[0] || imageUrl || undefined,
      imageUrls: videoImageUrls.length ? videoImageUrls : undefined,
      duration: resolved.duration,
      aspectRatio: resolved.aspectRatio,
      resolution: normalizeVideoResolution(resolved.resolution),
      videoMode: resolved.videoMode,
      watermark,
      creditsCost,
    };

    const result = await createAndEnqueue({
      userId: session.user.id,
      templateId,
      type,
      modelId: resolved.model,
      inputConfig,
      creditsCost,
      isAdmin: Boolean(isAdmin),
      mcName: mc.name,
    });
    if (result.error) return result.error;
    return result.response!;
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "生成失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
