import { NextRequest, NextResponse } from "next/server";
import { generateCode } from "@/lib/verification";

export async function POST(req: NextRequest) {
  const { phone, email } = await req.json();
  if (!phone && !email) return NextResponse.json({ error: "请提供手机号或邮箱" }, { status: 400 });
  await generateCode(phone, email);
  return NextResponse.json({ success: true, message: "验证码已发送" });
}
