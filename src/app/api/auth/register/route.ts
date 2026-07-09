import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCode } from "@/lib/verification";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const { phone, email, password, code } = await req.json();
    if (code) {
      const valid = await verifyCode(phone, email, code);
      if (!valid) return NextResponse.json({ error: "验证码无效或已过期" }, { status: 400 });
      const existing = phone ? await prisma.user.findUnique({ where: { phone } }) : await prisma.user.findUnique({ where: { email } });
      if (existing) return NextResponse.json({ error: "该账号已注册" }, { status: 409 });
      const user = await prisma.user.create({ data: phone ? { phone, name: "用户" + phone.slice(-4) } : { email, name: email!.split("@")[0] } });
      await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
      return NextResponse.json({ success: true });
    }
    if (!password || password.length < 6) return NextResponse.json({ error: "密码至少6位" }, { status: 400 });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: phone ? { phone, password: hashed, name: "用户" + phone.slice(-4) } : { email, password: hashed, name: email!.split("@")[0] } });
    await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "注册失败" }, { status: 500 });
  }
}
