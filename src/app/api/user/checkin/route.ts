import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  addDevCredits,
  findDevUserById,
  hasDevCheckinToday,
  useDevDataStore,
} from "@/lib/dev-store";

const CHECKIN_CREDITS = 5;
const SOURCE = "每日签到奖励";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }
  const userId = session.user.id;

  if (useDevDataStore()) {
    if (hasDevCheckinToday(userId)) {
      return NextResponse.json({ error: "今日已签到" }, { status: 400 });
    }
    const result = addDevCredits(userId, CHECKIN_CREDITS, SOURCE);
    if (!result) {
      return NextResponse.json({ error: "用户不存在，请重新登录" }, { status: 404 });
    }
    return NextResponse.json({
      credits: CHECKIN_CREDITS,
      balance: result.user.credits,
    });
  }

  const { prisma } = await import("@/lib/prisma");
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const existing = await prisma.creditTransaction.findFirst({
    where: { userId, source: SOURCE, createdAt: { gte: start } },
  });
  if (existing) {
    return NextResponse.json({ error: "今日已签到" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.userCredits.upsert({
      where: { userId },
      create: {
        userId,
        balance: CHECKIN_CREDITS,
        totalEarned: CHECKIN_CREDITS,
      },
      update: {
        balance: { increment: CHECKIN_CREDITS },
        totalEarned: { increment: CHECKIN_CREDITS },
      },
    }),
    prisma.creditTransaction.create({
      data: {
        userId,
        type: "earn",
        amount: CHECKIN_CREDITS,
        source: SOURCE,
      },
    }),
  ]);

  const credits = await prisma.userCredits.findUnique({ where: { userId } });
  return NextResponse.json({
    credits: CHECKIN_CREDITS,
    balance: credits?.balance ?? CHECKIN_CREDITS,
  });
}
