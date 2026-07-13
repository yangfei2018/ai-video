import { NextRequest, NextResponse } from "next/server";
import { generateCode } from "@/lib/verification";
import { sendEmailCode, sendSmsCode } from "@/lib/email";

export async function POST(req: NextRequest) {
  const { phone, email } = await req.json();
  if (!phone && !email) return NextResponse.json({ error: "请提供手机号或邮箱" }, { status: 400 });

  const code = await generateCode(phone, email);

  // 发送验证码
  let sent = false;
  if (email) sent = await sendEmailCode(email, code);
  if (phone) sent = await sendSmsCode(phone, code);

  // 开发模式：未开启 FORCE_EMAIL 时 toast 显示验证码
  if (process.env.NODE_ENV === "development" && process.env.FORCE_EMAIL !== "true") {
    return NextResponse.json({ success: true, message: "验证码已生成", code });
  }

  if (!sent) return NextResponse.json({ error: "验证码发送失败，请稍后重试" }, { status: 500 });

  return NextResponse.json({ success: true, message: "验证码已发送" });
}
