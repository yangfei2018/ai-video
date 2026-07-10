import { NextRequest, NextResponse } from "next/server";
import { generateCode } from "@/lib/verification";

export async function POST(req: NextRequest) {
  const { phone, email } = await req.json();
  if (!phone && !email) return NextResponse.json({ error: "请提供手机号或邮箱" }, { status: 400 });
  const code = await generateCode(phone, email);

  // 开发模式直接返回验证码，方便测试
  if (process.env.NODE_ENV === "development") {
    return NextResponse.json({ success: true, message: "验证码已发送", code });
  }

  return NextResponse.json({ success: true, message: "验证码已发送" });
}
