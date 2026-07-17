import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  findDevUserById,
  updateDevUser,
  useDevDataStore,
} from "@/lib/dev-store";

const INVITE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += INVITE_CHARS[Math.floor(Math.random() * INVITE_CHARS.length)];
  }
  return code;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  if (useDevDataStore()) {
    const user = findDevUserById(session.user.id);
    if (!user) {
      return NextResponse.json(
        { error: "用户不存在，请重新登录/注册" },
        { status: 404 }
      );
    }
    return NextResponse.json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: null,
        inviteCode: user.inviteCode,
        removeAiWatermark: user.removeAiWatermark,
        credits: user.credits,
        planKey: user.planKey,
        planExpiresAt: user.planExpiresAt,
      },
    });
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const [user, credits] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatar: true,
          inviteCode: true,
          removeAiWatermark: true,
          planKey: true,
          planExpiresAt: true,
        },
      }),
      prisma.userCredits.findUnique({ where: { userId: session.user.id } }),
    ]);
    if (!user) return NextResponse.json({ error: "用户不存在" }, { status: 404 });

    let inviteCode = user.inviteCode;
    if (!inviteCode) {
      for (let i = 0; i < 10; i++) {
        const code = generateInviteCode();
        try {
          const updated = await prisma.user.update({
            where: { id: user.id },
            data: { inviteCode: code },
            select: { inviteCode: true },
          });
          inviteCode = updated.inviteCode;
          break;
        } catch {
          /* retry */
        }
      }
    }

    return NextResponse.json({
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        inviteCode: inviteCode || "",
        removeAiWatermark: user.removeAiWatermark,
        credits: credits?.balance ?? 0,
        planKey: user.planKey,
        planExpiresAt: user.planExpiresAt,
      },
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "获取资料失败" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim()
        : undefined;
    const removeAiWatermark =
      typeof body.removeAiWatermark === "boolean"
        ? body.removeAiWatermark
        : undefined;

    if (useDevDataStore()) {
      const patch: { name?: string; removeAiWatermark?: boolean } = {};
      if (name !== undefined) patch.name = name;
      if (removeAiWatermark !== undefined) patch.removeAiWatermark = removeAiWatermark;
      updateDevUser(session.user.id, patch);
      return GET();
    }

    const { prisma } = await import("@/lib/prisma");
    const updates: { name?: string; removeAiWatermark?: boolean } = {};
    if (name !== undefined) updates.name = name;
    if (removeAiWatermark !== undefined) updates.removeAiWatermark = removeAiWatermark;
    if (Object.keys(updates).length > 0) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: updates,
      });
    }
    return GET();
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "更新资料失败" },
      { status: 500 }
    );
  }
}
