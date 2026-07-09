"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { Video, Mail, Phone, ArrowLeft, Loader2, Sparkles, Gift } from "lucide-react";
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
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 pt-20">
      <div className="absolute inset-0 overflow-hidden pointer-events-none"><div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-3xl"/></div>
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md relative z-10">
        <Link href="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-purple-500 shadow-lg shadow-primary/20"><Video className="h-5 w-5 text-white"/></div>
          <span className="font-bold text-xl gradient-text-warm">AI Video Studio</span>
        </Link>
        <div className="rounded-2xl bg-card border border-white/5 shadow-xl p-8">
          <h1 className="text-2xl font-bold text-center mb-1">创建账号</h1>
          <div className="flex items-center justify-center gap-1.5 mt-2 mb-6 text-sm">
            <Gift className="h-4 w-4 text-amber-400"/> <span className="text-muted-foreground">注册即送</span> <span className="font-bold text-amber-400">20 积分</span>
          </div>
          <div className="flex gap-2 mb-6">
            <button onClick={() => setMode("phone")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-xl border transition-all ${mode === "phone" ? "border-primary/50 bg-primary/10 text-primary" : "border-white/5 text-muted-foreground hover:text-foreground hover:border-white/10"}`}><Phone className="h-3.5 w-3.5"/>手机号</button>
            <button onClick={() => setMode("email")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium rounded-xl border transition-all ${mode === "email" ? "border-primary/50 bg-primary/10 text-primary" : "border-white/5 text-muted-foreground hover:text-foreground hover:border-white/10"}`}><Mail className="h-3.5 w-3.5"/>邮箱</button>
          </div>
          <div className="space-y-4">
            {mode === "phone" ? <Input className="bg-secondary/50 border-white/5" placeholder="请输入手机号" value={phone} onChange={e => setPhone(e.target.value)}/> : <Input className="bg-secondary/50 border-white/5" type="email" placeholder="请输入邮箱地址" value={email} onChange={e => setEmail(e.target.value)}/>}
            <Input className="bg-secondary/50 border-white/5" type="password" placeholder="设置密码（至少 6 位）" value={password} onChange={e => setPassword(e.target.value)}/>
            <div className="flex gap-2"><Input className="bg-secondary/50 border-white/5" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)}/><Button variant="outline" className="shrink-0 border-white/10" onClick={sendCode} disabled={countdown > 0}>{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button></div>
            <Button className="w-full gap-1.5 bg-gradient-to-r from-primary to-purple-500 shadow-lg shadow-primary/20" onClick={handleRegister} disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin"/>}<Sparkles className="h-4 w-4"/>注册并登录</Button>
          </div>
          <div className="mt-6 text-center text-sm text-muted-foreground">已有账号？ <Link href="/login" className="text-primary font-medium hover:underline">立即登录</Link></div>
        </div>
        <Link href="/" className="flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground mt-6"><ArrowLeft className="h-3.5 w-3.5"/>返回首页</Link>
      </motion.div>
    </div>
  );
}
