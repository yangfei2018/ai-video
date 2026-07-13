import nodemailer from "nodemailer";

// 开发模式：返回验证码，不真正发送
// 生产模式：通过 SMTP 发送邮件

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.qq.com",
    port: parseInt(process.env.SMTP_PORT || "465"),
    secure: true,
    auth: {
      user: process.env.SMTP_USER || "",
      pass: process.env.SMTP_PASS || "",
    },
  });
  return transporter;
}

export async function sendEmailCode(email: string, code: string): Promise<boolean> {
  // 开发模式跳过？除非设置了 FORCE_EMAIL=true
  if (process.env.NODE_ENV === "development" && process.env.FORCE_EMAIL !== "true") {
    console.log(`[邮件验证码] ${email}: ${code}`);
    return true;
  }

  // 生产模式：真实发送
  try {
    const t = getTransporter();
    await t.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: email,
      subject: "AI Video Studio - 登录验证码",
      html: `
        <div style="max-width:480px;margin:0 auto;padding:40px 30px;background:#0a0a0f;border-radius:16px;font-family:-apple-system,sans-serif">
          <h2 style="color:#6366f1;margin:0 0 8px">AI Video Studio</h2>
          <p style="color:#fff;font-size:16px;margin:0 0 24px">你的登录验证码：</p>
          <div style="background:#1a1a2e;padding:20px;border-radius:12px;text-align:center;margin-bottom:24px">
            <span style="font-size:32px;font-weight:700;color:#6366f1;letter-spacing:8px">${code}</span>
          </div>
          <p style="color:rgba(255,255,255,0.5);font-size:13px;margin:0">验证码 10 分钟内有效。如非本人操作，请忽略此邮件。</p>
        </div>
      `,
    });
    return true;
  } catch (e) {
    console.error("邮件发送失败:", e);
    return false;
  }
}

// 短信接口预留（接入阿里云短信时替换）
export async function sendSmsCode(phone: string, code: string): Promise<boolean> {
  if (process.env.NODE_ENV === "development") {
    console.log(`[短信验证码] ${phone}: ${code}`);
    return true;
  }
  // TODO: 接入阿里云短信服务
  // https://help.aliyun.com/document_detail/419273.html
  console.log(`[待发送短信] ${phone}: ${code}`);
  return false;
}
