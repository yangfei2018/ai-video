import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  allDevEarnTxs,
  findDevUserById,
  listDevTxs,
  useDevDataStore,
} from "@/lib/dev-store";

const PLAN_LABELS: Record<string, string> = {
  free: "免费版",
  starter: "入门体验版",
  standard: "标准版",
  pro: "专业版",
  enterprise: "企业定制版",
};

function summarizeEarn(rows: { amount: number; source: string }[]) {
  let earnedSubscription = 0;
  let earnedTopup = 0;
  let earnedGift = 0;
  for (const t of rows) {
    const amt = t.amount > 0 ? t.amount : 0;
    if (t.source.includes("会员订阅")) earnedSubscription += amt;
    else if (t.source.includes("积分充值")) earnedTopup += amt;
    else earnedGift += amt;
  }
  return { earnedSubscription, earnedTopup, earnedGift };
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const kind = sp.get("kind") || "all";
  const from = sp.get("from") || undefined;
  const to = sp.get("to") || undefined;
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(sp.get("pageSize") || "50", 10) || 50)
  );
  const userId = session.user.id;

  if (useDevDataStore()) {
    const user = findDevUserById(userId);
    const balance =
      user?.credits ??
      (typeof (session.user as { credits?: number }).credits === "number"
        ? (session.user as { credits?: number }).credits!
        : 20);
    const transactions = listDevTxs(userId, { kind, from, to, page, pageSize });
    const earn = allDevEarnTxs(userId);
    const { earnedSubscription, earnedTopup, earnedGift } = summarizeEarn(earn);
    const planKey = user?.planKey || "free";
    return NextResponse.json({
      data: {
        role: user?.role || "user",
        balance,
        totalEarned: user?.totalEarned ?? balance,
        totalSpent: user?.totalSpent ?? 0,
        transactions,
        page,
        pageSize,
        summary: {
          balance,
          totalEarned: user?.totalEarned ?? balance,
          totalSpent: user?.totalSpent ?? 0,
          earnedSubscription,
          earnedTopup,
          earnedGift,
          planKey,
          planExpiresAt: user?.planExpiresAt ?? null,
          planLabel: PLAN_LABELS[planKey] || "免费版",
        },
      },
    });
  }

  const { prisma } = await import("@/lib/prisma");
  const where: import("@prisma/client").Prisma.CreditTransactionWhereInput = {
    userId,
  };

  if (kind === "spend") {
    where.OR = [{ amount: { lt: 0 } }, { type: "spend" }];
  } else if (kind === "earn") {
    where.OR = [
      { amount: { gt: 0 } },
      { type: { in: ["earn", "refund"] } },
    ];
  }

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [user, credits, transactions, allEarn] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, planKey: true, planExpiresAt: true },
    }),
    prisma.userCredits.findUnique({ where: { userId } }),
    prisma.creditTransaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.creditTransaction.findMany({
      where: {
        userId,
        OR: [{ amount: { gt: 0 } }, { type: { in: ["earn", "refund"] } }],
      },
      select: { amount: true, source: true },
    }),
  ]);

  const { earnedSubscription, earnedTopup, earnedGift } =
    summarizeEarn(allEarn);
  const planKey = user?.planKey || "free";

  return NextResponse.json({
    data: {
      role: user?.role || "user",
      balance: credits?.balance ?? 0,
      totalEarned: credits?.totalEarned ?? 0,
      totalSpent: credits?.totalSpent ?? 0,
      transactions,
      page,
      pageSize,
      summary: {
        balance: credits?.balance ?? 0,
        totalEarned: credits?.totalEarned ?? 0,
        totalSpent: credits?.totalSpent ?? 0,
        earnedSubscription,
        earnedTopup,
        earnedGift,
        planKey,
        planExpiresAt: user?.planExpiresAt ?? null,
        planLabel: PLAN_LABELS[planKey] || "免费版",
      },
    },
  });
}
