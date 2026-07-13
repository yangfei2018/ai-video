"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { Video, Mail, Phone, ArrowLeft, Loader2, Sparkles, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

// TODO: 短信验证码上线后改为 true
const SHOW_PHONE_OPTION = false;

export default function LoginPage() {
  const router = useRouter(); const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"code" | "password">("code");
  const [loginType, setLoginType] = useState<"phone" | "email">("email");
  const [phone, setPhone] = useState(""); const [email, setEmail] = useState("");
  const [code, setCode] = useState(""); const [account, setAccount] = useState("");
  const [password, setPassword] = useState(""); const [countdown, setCountdown] = useState(0);
  const [showPwd, setShowPwd] = useState(false);

  const sendCode = async () => {
    try {
      const body = JSON.stringify({ phone: loginType === "phone" ? phone : undefined, email: loginType === "email" ? email : undefined });
      const res = await fetch("/api/auth/send-code", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      const data = await res.json();
      if (data.success) {
        toast.success(data.code ? `验证码: ${data.code}` : "验证码已发送");
        setCountdown(60); const t = setInterval(() => setCountdown((p) => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; }), 1000);
      } else toast.error("发送失败");
    } catch { toast.error("网络错误"); }
  };

  const handleCodeLogin = async () => {
    setLoading(true);
    const res = await signIn(loginType === "phone" ? "phone-code" : "email-code", { redirect: false, phone: loginType === "phone" ? phone : undefined, email: loginType === "email" ? email : undefined, code });
    if (res?.ok && !res?.error) { toast.success("登录成功"); router.push("/create"); router.refresh(); } else toast.error(res?.error ? "验证码错误" : "登录失败");
    setLoading(false);
  };

  const handlePasswordLogin = async () => {
    setLoading(true);
    const res = await signIn("password", { redirect: false, account, password });
    if (res?.ok && !res?.error) { toast.success("登录成功"); router.push("/create"); router.refresh(); } else toast.error("账号或密码错误");
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-[#6366f1]/5 blur-3xl" />
      </div>

      <div className="relative z-10 pt-8 px-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-white/35 hover:text-white/60 transition-colors">
          <ArrowLeft className="h-4 w-4" />返回首页
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 -mt-4">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[420px] relative z-10">

          <Link href="/" className="flex items-center justify-center gap-3 mb-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white shadow-xl shadow-[#6366f1]/25">
              <Video className="h-6 w-6" />
            </div>
            <span className="gradient-text-warm font-bold text-2xl tracking-tight">AI Video Studio</span>
          </Link>

          <div className="rounded-3xl bg-card/80 backdrop-blur-xl border border-white/[0.06] shadow-2xl shadow-black/20 p-9">
            <h1 className="text-[26px] font-bold text-center mb-1 tracking-tight">欢迎回来</h1>
            <p className="text-white/30 text-center text-sm mb-9">登录你的账号开始创作</p>

            {/* 登录方式切换 */}
            <div className="flex gap-2 mb-8">
              <button onClick={() => setMode("code")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-xl border transition-all active:scale-[0.97]
                  ${mode === "code" ? "border-[#6366f1]/30 bg-[#6366f1]/8 text-white" : "border-white/[0.06] text-white/35 hover:text-white/70 hover:border-white/10"}`}>
                验证码登录
              </button>
              <button onClick={() => setMode("password")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-xl border transition-all active:scale-[0.97]
                  ${mode === "password" ? "border-[#6366f1]/30 bg-[#6366f1]/8 text-white" : "border-white/[0.06] text-white/35 hover:text-white/70 hover:border-white/10"}`}>
                密码登录
              </button>
            </div>

            {mode === "code" ? (
              <div className="space-y-5">
                {/* 手机/邮箱切换 — 短信上线后放开 */}
                {SHOW_PHONE_OPTION && (
                  <div className="flex gap-2">
                    <button onClick={() => setLoginType("email")}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-xl border transition-all active:scale-[0.97]
                        ${loginType === "email" ? "border-[#6366f1]/30 bg-[#6366f1]/8 text-white" : "border-white/[0.06] text-white/35 hover:text-white/70 hover:border-white/10"}`}>
                      <Mail className="h-4 w-4" />邮箱
                    </button>
                    <button onClick={() => setLoginType("phone")}
                      className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-xl border transition-all active:scale-[0.97]
                        ${loginType === "phone" ? "border-[#6366f1]/30 bg-[#6366f1]/8 text-white" : "border-white/[0.06] text-white/35 hover:text-white/70 hover:border-white/10"}`}>
                      <Phone className="h-4 w-4" />手机号
                    </button>
                  </div>
                )}

                {loginType === "phone" ? (
                  <Input className="h-14 bg-white/[0.03] border-white/[0.08] rounded-2xl text-base px-5 focus:border-[#6366f1]/40 placeholder:text-white/20" placeholder="请输入手机号" value={phone} onChange={e => setPhone(e.target.value)} />
                ) : (
                  <Input className="h-14 bg-white/[0.03] border-white/[0.08] rounded-2xl text-base px-5 focus:border-[#6366f1]/40 placeholder:text-white/20" type="email" placeholder="请输入邮箱" value={email} onChange={e => setEmail(e.target.value)} />
                )}

                <div className="flex gap-3">
                  <Input className="h-14 flex-1 bg-white/[0.03] border-white/[0.08] rounded-2xl text-base px-5 focus:border-[#6366f1]/40 placeholder:text-white/20" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)} />
                  <Button variant="outline" onClick={sendCode} disabled={countdown > 0} className="h-14 shrink-0 border-white/[0.08] hover:bg-white/[0.04] rounded-2xl px-6 text-sm">{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button>
                </div>

                <Button className="w-full h-14 gap-2 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-medium rounded-2xl text-base shadow-xl shadow-[#6366f1]/20 hover:shadow-2xl hover:shadow-[#6366f1]/30 transition-all active:scale-[0.99]" onClick={handleCodeLogin} disabled={loading}>
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Sparkles className="h-5 w-5" />登录</>}
                </Button>
              </div>
            ) : (
              <div className="space-y-5">
                <Input className="h-14 bg-white/[0.03] border-white/[0.08] rounded-2xl text-base px-5 focus:border-[#6366f1]/40 placeholder:text-white/20" placeholder="手机号或邮箱" value={account} onChange={e => setAccount(e.target.value)} />
                <div className="relative">
                  <Input className="h-14 bg-white/[0.03] border-white/[0.08] rounded-2xl text-base px-5 pr-12 focus:border-[#6366f1]/40 placeholder:text-white/20" type={showPwd ? "text" : "password"} placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} />
                  <button onClick={() => setShowPwd(!showPwd)} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-white/20 hover:text-white/40 transition-colors">
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button className="w-full h-14 gap-2 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-medium rounded-2xl text-base shadow-xl shadow-[#6366f1]/20 hover:shadow-2xl hover:shadow-[#6366f1]/30 transition-all active:scale-[0.99]" onClick={handlePasswordLogin} disabled={loading}>
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Sparkles className="h-5 w-5" />登录</>}
                </Button>
              </div>
            )}
          </div>

          <div className="mt-8 text-center text-sm text-white/25">
            还没有账号？{" "}
            <Link href="/register" className="text-[#6366f1] font-medium hover:text-[#818cf8] transition-colors">立即注册</Link>
          </div>
        </motion.div>
      </div>

      <div className="h-12" />
    </div>
  );
}
