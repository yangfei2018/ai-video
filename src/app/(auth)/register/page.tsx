"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { Video, Mail, Phone, ArrowLeft, Loader2, Sparkles, Gift, Zap, Star, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function RegisterPage() {
  const router = useRouter(); const [loading, setLoading] = useState(false); const [mode, setMode] = useState<"phone"|"email">("phone");
  const [phone, setPhone] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [code, setCode] = useState(""); const [countdown, setCountdown] = useState(0);

  const sendCode = async () => {
    try {
      const body = JSON.stringify(mode === "phone" ? { phone } : { email });
      const res = await fetch("/api/auth/send-code", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      if ((await res.json()).success) { toast.success("验证码已发送"); setCountdown(60); const t = setInterval(() => setCountdown(p => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; }), 1000); }
      else toast.error("发送失败");
    } catch { toast.error("网络错误"); }
  };

  const handleRegister = async () => {
    if (!password || password.length < 6) { toast.error("密码至少 6 位"); return; }
    setLoading(true);
    try {
      const body = JSON.stringify(mode === "phone" ? { phone, password, code } : { email, password, code });
      const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      if (res.ok) {
        toast.success("注册成功"); const r = await signIn("credentials", { redirect: false, phone: mode === "phone" ? phone : undefined, email: mode === "email" ? email : undefined, code });
        if (r?.ok) { router.push("/create"); router.refresh(); }
      } else toast.error((await res.json()).error || "注册失败");
    } catch { toast.error("注册失败"); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex">
      {/* ====== Left: Brand Panel ====== */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[560px] relative overflow-hidden bg-gradient-to-br from-[#0f0f1a] via-[#131028] to-[#0a0a14]">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-1/3 -left-1/4 w-[600px] h-[600px] rounded-full bg-[#6366f1]/8 blur-3xl" />
          <div className="absolute -bottom-1/3 -right-1/4 w-[500px] h-[500px] rounded-full bg-[#a855f7]/6 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />
        </div>
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white shadow-lg shadow-[#6366f1]/30 group-hover:shadow-[#6366f1]/50 transition-shadow">
              <Video className="h-5 w-5" />
            </div>
            <span className="gradient-text-warm font-bold text-xl">AI Video Studio</span>
          </Link>
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-3 leading-tight">开始你的<br />AI 创作之旅</h2>
              <p className="text-white/50 text-sm leading-relaxed">注册即送积分，免费体验 AI 视频生成</p>
            </div>
            <div className="space-y-4">
              {[
                { icon: Gift, title: "注册即送 20 积分", desc: "免费体验 AI 视频生成" },
                { icon: Zap, title: "每日登录赠送 5 积分", desc: "积分永不过期" },
                { icon: Shield, title: "生成内容版权归你", desc: "支持全部商业用途" },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
                    <item.icon className="h-4 w-4 text-[#6366f1]" />
                  </div>
                  <div><div className="text-sm font-medium text-white">{item.title}</div><div className="text-xs text-white/40">{item.desc}</div></div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-white/25">© 2026 AI Video Studio</p>
        </div>
      </div>

      {/* ====== Right: Register Form ====== */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[420px]">
          <Link href="/" className="lg:hidden flex items-center justify-center gap-2.5 mb-10">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white shadow-lg"><Video className="h-5 w-5" /></div>
            <span className="gradient-text-warm font-bold text-lg">AI Video Studio</span>
          </Link>

          <h1 className="text-2xl font-bold mb-1">创建账号</h1>
          <div className="flex items-center gap-1.5 mt-1.5 mb-8 text-sm">
            <Gift className="h-4 w-4 text-amber-400" />
            <span className="text-muted-foreground">注册即送</span>
            <span className="font-bold text-amber-400">20 积分</span>
          </div>

          <div className="flex gap-2 mb-6">
            <button onClick={() => setMode("phone")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-xl border transition-all active:scale-[0.97]
                ${mode === "phone" ? "border-[#6366f1]/40 bg-[#6366f1]/10 text-white" : "border-white/5 text-white/50 hover:text-white hover:border-white/10"}`}>
              <Phone className="h-4 w-4" />手机号
            </button>
            <button onClick={() => setMode("email")}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-xl border transition-all active:scale-[0.97]
                ${mode === "email" ? "border-[#6366f1]/40 bg-[#6366f1]/10 text-white" : "border-white/5 text-white/50 hover:text-white hover:border-white/10"}`}>
              <Mail className="h-4 w-4" />邮箱
            </button>
          </div>

          <div className="space-y-4">
            {mode === "phone" ? (
              <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" placeholder="请输入手机号" value={phone} onChange={e => setPhone(e.target.value)} />
            ) : (
              <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" type="email" placeholder="请输入邮箱地址" value={email} onChange={e => setEmail(e.target.value)} />
            )}
            <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" type="password" placeholder="设置密码（至少 6 位）" value={password} onChange={e => setPassword(e.target.value)} />
            <div className="flex gap-3">
              <Input className="h-12 flex-1 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)} />
              <Button variant="outline" onClick={sendCode} disabled={countdown > 0} className="h-12 shrink-0 border-white/10 hover:bg-white/5 rounded-xl px-6">{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button>
            </div>
            <Button className="w-full h-12 gap-1.5 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-medium rounded-xl shadow-lg shadow-[#6366f1]/20 hover:shadow-xl hover:shadow-[#6366f1]/30 transition-all active:scale-[0.98]" onClick={handleRegister} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4" />注册并登录</>}
            </Button>
          </div>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            已有账号？{" "}
            <Link href="/login" className="text-[#6366f1] font-medium hover:underline underline-offset-4">立即登录</Link>
          </div>

          <Link href="/" className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-white mt-6 transition-colors">
            <ArrowLeft className="h-4 w-4" />返回首页
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
