import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { imageQueue, videoQueue } from "@/lib/queue";
import { unlink } from "fs/promises";
import path from "path";

const IMAGE_TYPES = new Set(["text2image", "image2image"]);

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const { id } = await params;
  const g = await prisma.aIGeneration.findUnique({ where: { id } });
  if (!g || g.userId !== session.user.id) return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  return NextResponse.json({
    taskId: g.id,
    status: g.status,
    progress: g.progress,
    videoUrl: g.outputVideoUrl,
    imageUrl: g.outputImageUrl,
    thumbnailUrl: g.thumbnailUrl,
    error: g.errorMessage,
    type: g.type,
    createdAt: g.createdAt,
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const { id } = await params;
    const g = await prisma.aIGeneration.findUnique({ where: { id } });
    if (!g || g.userId !== session.user.id) {
      return NextResponse.json({ error: "记录不存在" }, { status: 404 });
    }

    // 1. 移除队列中的待处理任务（如仍在排队/处理中）
    if (g.status === "pending" || g.status === "processing") {
      const queue = IMAGE_TYPES.has(g.type) ? imageQueue : videoQueue;
      const jobs = await queue.getJobs(["waiting", "active", "delayed"]);
      for (const job of jobs) {
        if (job.data?.generationId === id && job.id) {
          await queue.remove(job.id).catch(() => {});
        }
      }
    }

    // 2. 退积分（仅当实际消费了积分，且未被 worker 退过）
    if (g.creditsCost > 0) {
      const existingRefund = await prisma.creditTransaction.findFirst({
        where: { userId: g.userId, type: "refund", referenceId: g.id },
      });
      if (!existingRefund) {
        await prisma.$transaction([
          prisma.userCredits.update({
            where: { userId: g.userId },
            data: { balance: { increment: g.creditsCost }, totalSpent: { decrement: g.creditsCost } },
          }),
          prisma.creditTransaction.create({
            data: {
              userId: g.userId,
              type: "refund",
              amount: g.creditsCost,
              source: "用户删除生成记录",
              referenceId: g.id,
            },
          }),
        ]);
      }
    }

    // 3. 清理关联的 UserAsset（无 cascade，需先删）
    await prisma.userAsset.deleteMany({ where: { generationId: id } });

    // 4. 清理关联的 CreditTransaction
    await prisma.creditTransaction.deleteMany({ where: { referenceId: id } });

    // 5. 删除 AIGeneration 记录
    await prisma.aIGeneration.delete({ where: { id } });

    // 6. 删除磁盘产物（best-effort）
    const videoDir = path.join(process.cwd(), "public", "videos");
    for (const suffix of [".mp4", ".raw.mp4"]) {
      try {
        await unlink(path.join(videoDir, `${id}${suffix}`));
      } catch {
        // 文件可能不存在，静默忽略
      }
    }
    const imageDir = path.join(process.cwd(), "public", "images");
    for (const suffix of [".png", ".jpg", ".jpeg", ".webp"]) {
      try {
        await unlink(path.join(imageDir, `${id}${suffix}`));
      } catch {
        // ignore
      }
    }
    // 多图：{id}-1.png ...
    for (let i = 0; i < 16; i++) {
      for (const suffix of [".png", ".jpg", ".jpeg", ".webp"]) {
        try {
          await unlink(path.join(imageDir, `${id}-${i}${suffix}`));
        } catch {
          // ignore
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "删除失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
