import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const pageSize = parseInt(url.searchParams.get("pageSize") || "12");
  const status = url.searchParams.get("status");
  const where: any = { userId: session.user.id };
  if (status) where.status = status;
  const [list, total] = await Promise.all([
    prisma.aIGeneration.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.aIGeneration.count({ where }),
  ]);
  return NextResponse.json({ data: list, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}
