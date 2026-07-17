import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { imageQueue, videoQueue } from "@/lib/queue";
import { getAvailableModels } from "@/lib/ai/gateway";
import { assertPublicImageUrl } from "@/lib/oss";
import { resolveGenerationParams } from "@/lib/ai/seedance-config";
import { resolveImageParams } from "@/lib/ai/seedream-config";
import { enhancePrompt } from "@/lib/prompt-enhancer";
import { translateToEnglish } from "@/lib/ai/llm-enhancer";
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
      templateId,
      duration,
      aspectRatio,
      resolution,
      videoMode,
      category,
      hook,
      scriptSkeleton,
      skipEnhance,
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

    let effectiveSkeleton: string | undefined = scriptSkeleton;
    if (!effectiveSkeleton && templateId) {
      const tpl = await prisma.template.findFirst({ where: { id: templateId, isActive: true } });
      const tplConfig = (tpl?.config || {}) as Record<string, unknown>;
      if (typeof tplConfig.scriptSkeleton === "string") effectiveSkeleton = tplConfig.scriptSkeleton;
    }

    // LLM 分镜只走 /api/ai/enhance-prompt；此处生成请求不再同步调用大模型，
    // 避免「一点生成就卡住数分钟」。无预生成脚本时仅用轻量规则引擎包装。
    const prompt = rawPrompt
      ? Boolean(skipEnhance)
        ? String(rawPrompt).trim()
        : enhancePrompt(String(rawPrompt).trim(), {
            aspectRatio: resolved.aspectRatio,
            duration: resolved.duration,
            resolution: resolved.resolution,
            category,
            hook,
            scriptSkeleton: effectiveSkeleton,
          })
      : rawPrompt;

    const models = getAvailableModels(["text2video", "image2video"]);
    const mc = models.find((m) => m.id === resolved.model) || models.find((m) => m.id === rawModel);
    if (!mc) return NextResponse.json({ error: "不支持的模型" }, { status: 400 });

    // 静默翻译：检测原始输入是否含中文，含则翻译成英文投稿
    let finalPrompt = prompt;
    const rawText = String(rawPrompt || "").trim();
    const looksChinese = rawText && /[一-鿿]/.test(rawText);
    if (prompt && looksChinese) {
      const translated = await translateToEnglish(String(prompt).trim(), {
        aspectRatio: resolved.aspectRatio,
        duration: resolved.duration,
      });
      if (translated) finalPrompt = translated;
    }

    const inputConfig = {
      model: resolved.model,
      prompt: finalPrompt,
      imageUrl,
      duration: resolved.duration,
      aspectRatio: resolved.aspectRatio,
      resolution: resolved.resolution,
      videoMode: resolved.videoMode,
      watermark,
    };

    const result = await createAndEnqueue({
      userId: session.user.id,
      templateId,
      type,
      modelId: resolved.model,
      inputConfig,
      creditsCost: mc.creditsPerTask,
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
