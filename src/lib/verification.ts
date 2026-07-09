import { prisma } from "./prisma";

export async function generateCode(phone?: string, email?: string): Promise<string> {
  const code = Math.floor(100000 + Math.random() * 900000).toString();

  await prisma.verificationCode.create({
    data: {
      phone: phone || null,
      email: email || null,
      code,
      type: "login",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10分钟有效
    },
  });

  // 生产环境接入阿里云短信/邮件服务
  if (process.env.NODE_ENV === "development") {
    console.log(`[验证码] ${phone || email}: ${code}`);
  }

  return code;
}

export async function verifyCode(phone?: string, email?: string, code?: string): Promise<boolean> {
  if (!code) return false;

  const record = await prisma.verificationCode.findFirst({
    where: {
      ...(phone ? { phone } : { email }),
      code,
      used: false,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record || record.expiresAt < new Date()) return false;

  await prisma.verificationCode.update({ where: { id: record.id }, data: { used: true } });
  return true;
}
