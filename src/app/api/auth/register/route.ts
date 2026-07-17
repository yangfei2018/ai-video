import { NextRequest, NextResponse } from "next/server";
import { verifyCode } from "@/lib/verification";
import { createDevUser, findDevUser } from "@/lib/dev-store";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const { phone, email, password, code } = await req.json();

    // 开发模式：内存存储
    if (process.env.NODE_ENV === "development") {
      if (code) {
        const valid = await verifyCode(phone, email, code);
        if (!valid) return NextResponse.json({ error: "验证码无效或已过期" }, { status: 400 });
        if (findDevUser(phone, email)) {
          const existing = findDevUser(phone, email);
          // 用户已存在但没有密码 → 补设密码
          if (existing && !existing.password && password && password.length >= 6) {
            existing.password = await bcrypt.hash(password, 10);
            return NextResponse.json({ success: true });
          }
          return NextResponse.json({ error: "该账号已注册" }, { status: 409 });
        }
        const hashedPwd = password && password.length >= 6 ? await bcrypt.hash(password, 10) : null;
        createDevUser({ phone: phone || null, email: email || null, password: hashedPwd, name: phone ? "用户" + phone.slice(-4) : email!.split("@")[0] });
        return NextResponse.json({ success: true });
      }
      if (!password || password.length < 6) return NextResponse.json({ error: "密码至少6位" }, { status: 400 });
      if (findDevUser(phone, email)) return NextResponse.json({ error: "该账号已注册" }, { status: 409 });
      const hashed = await bcrypt.hash(password, 10);
      createDevUser({ phone: phone || null, email: email || null, password: hashed, name: phone ? "用户" + phone.slice(-4) : email!.split("@")[0] });
      return NextResponse.json({ success: true });
    }

    // 生产模式：Prisma
    const { prisma } = await import("@/lib/prisma");
    if (code) {
      const valid = await verifyCode(phone, email, code);
      if (!valid) return NextResponse.json({ error: "验证码无效或已过期" }, { status: 400 });
      const existing = phone ? await prisma.user.findUnique({ where: { phone } }) : await prisma.user.findUnique({ where: { email } });
      if (existing) {
        // 用户已存在但没有密码 → 补设密码（之前的注册流程中断了）
        if (!existing.password && password && password.length >= 6) {
          const hashedPwd = await bcrypt.hash(password, 10);
          await prisma.user.update({ where: { id: existing.id }, data: { password: hashedPwd } });
          return NextResponse.json({ success: true });
        }
        return NextResponse.json({ error: "该账号已注册" }, { status: 409 });
      }
      const hashedPwd = password && password.length >= 6 ? await bcrypt.hash(password, 10) : null;
      const user = await prisma.user.create({ data: phone ? { phone, password: hashedPwd, name: "用户" + phone.slice(-4) } : { email, password: hashedPwd, name: email!.split("@")[0] } });
      await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
      await prisma.creditTransaction.create({
        data: { userId: user.id, type: "earn", amount: 20, source: "注册赠送" },
      });
      return NextResponse.json({ success: true });
    }
    if (!password || password.length < 6) return NextResponse.json({ error: "密码至少6位" }, { status: 400 });
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: phone ? { phone, password: hashed, name: "用户" + phone.slice(-4) } : { email, password: hashed, name: email!.split("@")[0] } });
    await prisma.userCredits.create({ data: { userId: user.id, balance: 20, totalEarned: 20 } });
    await prisma.creditTransaction.create({
      data: { userId: user.id, type: "earn", amount: 20, source: "注册赠送" },
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("注册失败:", e);
    return NextResponse.json({ error: "注册失败: " + (e.message || "") }, { status: 500 });
  }
}
