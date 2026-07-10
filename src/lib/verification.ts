import { prisma } from "./prisma";

// 开发模式：内存存储验证码，不需要数据库
const devStore: { phone?: string; email?: string; code: string; expiresAt: Date }[] = [];

export async function generateCode(phone?: string, email?: string): Promise<string> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // 开发模式：存内存
  if (process.env.NODE_ENV === "development") {
    devStore.push({ phone: phone || undefined, email: email || undefined, code, expiresAt });
    console.log(`[验证码] ${phone || email}: ${code}`);
    return code;
  }

  // 生产模式：存数据库
  try {
    await prisma.verificationCode.create({
      data: { phone: phone || null, email: email || null, code, type: "login", expiresAt },
    });
  } catch (e) {
    console.error("验证码存储失败:", e);
  }
  return code;
}

export async function verifyCode(phone?: string, email?: string, code?: string): Promise<boolean> {
  if (!code) return false;

  // 开发模式：检查内存
  if (process.env.NODE_ENV === "development") {
    const idx = devStore.findIndex(r =>
      (phone ? r.phone === phone : r.email === email) && r.code === code && r.expiresAt > new Date()
    );
    if (idx === -1) return false;
    devStore.splice(idx, 1); // 用掉就删
    return true;
  }

  // 生产模式：查数据库
  try {
    const record = await prisma.verificationCode.findFirst({
      where: { ...(phone ? { phone } : { email }), code, used: false },
      orderBy: { createdAt: "desc" },
    });
    if (!record || record.expiresAt < new Date()) return false;
    await prisma.verificationCode.update({ where: { id: record.id }, data: { used: true } });
    return true;
  } catch {
    return false;
  }
}
