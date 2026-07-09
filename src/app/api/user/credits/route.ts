import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  const c = await prisma.userCredits.findUnique({ where: { userId: session.user.id } });
  const tx = await prisma.creditTransaction.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: "desc" }, take: 50 });
  return NextResponse.json({ data: { balance: c?.balance ?? 0, totalEarned: c?.totalEarned ?? 0, totalSpent: c?.totalSpent ?? 0, transactions: tx } });
}
