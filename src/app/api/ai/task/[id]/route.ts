import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const { id } = await params;
  const g = await prisma.aIGeneration.findUnique({ where: { id } });
  if (!g || g.userId !== session.user.id) return NextResponse.json({ error: "记录不存在" }, { status: 404 });
  return NextResponse.json({ taskId: g.id, status: g.status, progress: g.progress, videoUrl: g.outputVideoUrl, thumbnailUrl: g.thumbnailUrl, error: g.errorMessage, createdAt: g.createdAt });
}
