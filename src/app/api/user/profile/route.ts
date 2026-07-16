import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const INVITE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += INVITE_CHARS[Math.floor(Math.random() * INVITE_CHARS.length)];
  }
  return code;
}

async function ensureInviteCode(userId: string, existing?: string | null): Promise<string> {
  if (existing) return existing;

  for (let attempt = 0; attempt < 10; attempt++) {
    const code = generateInviteCode();
    try {
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { inviteCode: code },
        select: { inviteCode: true },
      });
      if (updated.inviteCode) return updated.inviteCode;
    } catch {
      // unique collision, retry
    }
  }
  throw new Error("邀请码生成失败");
}

async function buildProfileResponse(userId: string) {
  const [user, credits] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        inviteCode: true,
        removeAiWatermark: true,
      },
    }),
    prisma.userCredits.findUnique({ where: { userId } }),
  ]);

  if (!user) return null;

  const inviteCode = await ensureInviteCode(userId, user.inviteCode);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    inviteCode,
    removeAiWatermark: user.removeAiWatermark,
    credits: credits?.balance ?? 0,
  };
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const data = await buildProfileResponse(session.user.id);
    if (!data) return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    return NextResponse.json({ data });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "获取资料失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updates: { name?: string; removeAiWatermark?: boolean } = {};

    if (typeof body.name === "string") {
      const trimmed = body.name.trim();
      if (trimmed) updates.name = trimmed;
    }
    if (typeof body.removeAiWatermark === "boolean") {
      updates.removeAiWatermark = body.removeAiWatermark;
    }

    if (Object.keys(updates).length > 0) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: updates,
      });
    }

    const data = await buildProfileResponse(session.user.id);
    if (!data) return NextResponse.json({ error: "用户不存在" }, { status: 404 });
    return NextResponse.json({ data });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "更新资料失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
