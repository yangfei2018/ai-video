import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { imageQueue, videoQueue } from "@/lib/queue";
import { unlink } from "fs/promises";
import path from "path";

const IMAGE_TYPES = new Set(["text2image", "image2image"]);

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const pageSize = parseInt(url.searchParams.get("pageSize") || "12");
  const status = url.searchParams.get("status");
  const typeParam = url.searchParams.get("type"); // e.g. text2image,image2image or video|image
  const where: any = { userId: session.user.id };
  if (status) where.status = status;
  if (typeParam === "video") {
    where.type = { in: ["text2video", "image2video"] };
  } else if (typeParam === "image") {
    where.type = { in: ["text2image", "image2image"] };
  } else if (typeParam) {
    const types = typeParam.split(",").map((t) => t.trim()).filter(Boolean);
    if (types.length === 1) where.type = types[0];
    else if (types.length > 1) where.type = { in: types };
  }
  const [list, total] = await Promise.all([
    prisma.aIGeneration.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.aIGeneration.count({ where }),
  ]);
  return NextResponse.json({ data: list, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body = await req.json();
    const ids: string[] = body?.ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "请提供要删除的记录ID列表" }, { status: 400 });
    }

    let deleted = 0;
    const errors: string[] = [];

    for (const id of ids) {
      try {
        const g = await prisma.aIGeneration.findUnique({ where: { id } });
        if (!g || g.userId !== session.user.id) {
          errors.push(`${id}: 记录不存在或无权操作`);
          continue;
        }

        // 移除队列任务
        if (g.status === "pending" || g.status === "processing") {
          const queue = IMAGE_TYPES.has(g.type) ? imageQueue : videoQueue;
          const jobs = await queue.getJobs(["waiting", "active", "delayed"]);
          for (const job of jobs) {
            if (job.data?.generationId === id && job.id) {
              await queue.remove(job.id).catch(() => {});
            }
          }
        }

        // 退积分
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
                  source: "用户批量删除生成记录",
                  referenceId: g.id,
                },
              }),
            ]);
          }
        }

        // 清理 DB
        await prisma.userAsset.deleteMany({ where: { generationId: id } });
        await prisma.creditTransaction.deleteMany({ where: { referenceId: id } });
        await prisma.aIGeneration.delete({ where: { id } });

        // 清理磁盘文件
        const videoDir = path.join(process.cwd(), "public", "videos");
        for (const suffix of [".mp4", ".raw.mp4"]) {
          try { await unlink(path.join(videoDir, `${id}${suffix}`)); } catch {}
        }
        const imageDir = path.join(process.cwd(), "public", "images");
        for (const suffix of [".png", ".jpg", ".jpeg", ".webp"]) {
          try { await unlink(path.join(imageDir, `${id}${suffix}`)); } catch {}
        }
        for (let i = 0; i < 16; i++) {
          for (const suffix of [".png", ".jpg", ".jpeg", ".webp"]) {
            try { await unlink(path.join(imageDir, `${id}-${i}${suffix}`)); } catch {}
          }
        }

        deleted++;
      } catch (e: any) {
        errors.push(`${id}: ${e.message || "删除失败"}`);
      }
    }

    return NextResponse.json({ success: true, count: deleted, errors: errors.length > 0 ? errors : undefined });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "批量删除失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
