import { prisma } from "./prisma";

// 用 globalThis 存储，避免 Next.js HMR 热更新清空数据
const globalStore = globalThis as any;
if (!globalStore.__devCodes) globalStore.__devCodes = [];
const devStore: { phone?: string; email?: string; code: string; expiresAt: number }[] = globalStore.__devCodes;

export async function generateCode(phone?: string, email?: string): Promise<string> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 30 * 60 * 1000; // 30分钟有效

  // 开发模式：存内存
  if (process.env.NODE_ENV === "development") {
    devStore.push({ phone: phone || undefined, email: email || undefined, code, expiresAt });
    console.log(`[验证码] ${phone || email}: ${code} | 有效至 ${new Date(expiresAt).toLocaleTimeString()} | 当前 ${devStore.length} 条`);
    return code;
  }

  // 生产模式：存数据库
  try {
    await prisma.verificationCode.create({
      data: { phone: phone || null, email: email || null, code, type: "login", expiresAt: new Date(expiresAt) },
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
    const now = Date.now();
    console.log(`[验证] 查找 ${phone || email} / ${code} | 共 ${devStore.length} 条记录`);
    const idx = devStore.findIndex(r => {
      const match = phone ? r.phone === phone : r.email === email;
      if (match) console.log(`  → 匹配到 ${r.code} | 过期时间: ${new Date(r.expiresAt).toLocaleTimeString()} | 剩余: ${Math.round((r.expiresAt - now) / 1000)}s`);
      return match && r.code === code && r.expiresAt > now;
    });
    if (idx === -1) {
      console.log(`[验证] 未找到有效验证码`);
      return false;
    }
    devStore.splice(idx, 1);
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
