/**
 * 升级用户为管理员
 * 用法: npx tsx scripts/promote-admin.ts 用户邮箱
 * 示例: npx tsx scripts/promote-admin.ts yangfei@dawnlinkdata.com
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.log("用法: npx tsx scripts/promote-admin.ts <邮箱>");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.log(`❌ 未找到用户: ${email}`);
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { role: "admin" },
  });

  // 管理员给足积分
  const credits = await prisma.userCredits.findUnique({ where: { userId: user.id } });
  if (credits) {
    await prisma.userCredits.update({
      where: { userId: user.id },
      data: { balance: 999999, totalEarned: 999999 },
    });
  } else {
    await prisma.userCredits.create({
      data: { userId: user.id, balance: 999999, totalEarned: 999999 },
    });
  }

  console.log(`✅ ${email} 已升级为管理员 (积分: 999999)`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
