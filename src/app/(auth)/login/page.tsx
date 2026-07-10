"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { Video, Mail, Phone, ArrowLeft, Loader2, Sparkles, Zap, Star, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export default function LoginPage() {
  const router = useRouter(); const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState(""); const [email, setEmail] = useState("");
  const [code, setCode] = useState(""); const [account, setAccount] = useState("");
  const [password, setPassword] = useState(""); const [countdown, setCountdown] = useState(0);

  const sendCode = async () => {
    try {
      const body = JSON.stringify({ phone: phone || undefined, email: email || undefined });
      const res = await fetch("/api/auth/send-code", { method: "POST", headers: { "Content-Type": "application/json" }, body });
      if ((await res.json()).success) { toast.success("验证码已发送"); setCountdown(60); const t = setInterval(() => setCountdown((p) => { if (p <= 1) { clearInterval(t); return 0; } return p - 1; }), 1000); }
      else toast.error("发送失败");
    } catch { toast.error("网络错误"); }
  };

  const handleCodeLogin = async (type: "phone" | "email") => {
    setLoading(true);
    const res = await signIn("credentials", { redirect: false, phone: type === "phone" ? phone : undefined, email: type === "email" ? email : undefined, code });
    if (res?.ok) { toast.success("登录成功"); router.push("/create"); router.refresh(); } else toast.error("验证码错误");
    setLoading(false);
  };

  const handlePasswordLogin = async () => {
    setLoading(true);
    const res = await signIn("credentials", { redirect: false, account, password });
    if (res?.ok) { toast.success("登录成功"); router.push("/create"); router.refresh(); } else toast.error("账号或密码错误");
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex">
      {/* ====== Left: Brand Panel ====== */}
      <div className="hidden lg:flex lg:w-[480px] xl:w-[560px] relative overflow-hidden bg-gradient-to-br from-[#0f0f1a] via-[#131028] to-[#0a0a14]">
        {/* 装饰光晕 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-1/3 -left-1/4 w-[600px] h-[600px] rounded-full bg-[#6366f1]/8 blur-3xl" />
          <div className="absolute -bottom-1/3 -right-1/4 w-[500px] h-[500px] rounded-full bg-[#a855f7]/6 blur-3xl" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:64px_64px]" />
        </div>

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white shadow-lg shadow-[#6366f1]/30 group-hover:shadow-[#6366f1]/50 transition-shadow">
              <Video className="h-5 w-5" />
            </div>
            <span className="gradient-text-warm font-bold text-xl">AI Video Studio</span>
          </Link>

          {/* 中间品牌内容 */}
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-3 leading-tight">
                用 AI 重新定义<br />视频创作
              </h2>
              <p className="text-white/50 text-sm leading-relaxed">
                基于垂直领域的 AI 视频生成平台，接入顶级模型，3分钟出片，效率提升 500 倍
              </p>
            </div>

            {/* 亮点 */}
            <div className="space-y-4">
              {[
                { icon: Zap, title: "50+ 精选模板", desc: "覆盖电商全品类场景" },
                { icon: Star, title: "4 大顶级模型", desc: "Seedance / 可灵 / 即梦 / 通义" },
                { icon: Shield, title: "商用无忧", desc: "生成内容版权归你所有" },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
                    <item.icon className="h-4 w-4 text-[#6366f1]" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">{item.title}</div>
                    <div className="text-xs text-white/40">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 底部 */}
          <p className="text-xs text-white/25">© 2026 AI Video Studio</p>
        </div>
      </div>

      {/* ====== Right: Login Form ====== */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[420px]">
          {/* 移动端Logo */}
          <Link href="/" className="lg:hidden flex items-center justify-center gap-2.5 mb-10">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white shadow-lg"><Video className="h-5 w-5" /></div>
            <span className="gradient-text-warm font-bold text-lg">AI Video Studio</span>
          </Link>

          <h1 className="text-2xl font-bold mb-1">欢迎回来</h1>
          <p className="text-muted-foreground text-sm mb-8">登录你的账号开始创作</p>

          <Tabs defaultValue="code">
            <TabsList className="w-full mb-8 bg-secondary p-1 rounded-xl">
              <TabsTrigger value="code" className="flex-1 rounded-lg text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm">验证码登录</TabsTrigger>
              <TabsTrigger value="password" className="flex-1 rounded-lg text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm">密码登录</TabsTrigger>
            </TabsList>

            <TabsContent value="code" className="space-y-5">
              <Tabs defaultValue="phone">
                <TabsList className="w-full mb-5 bg-transparent p-0 gap-1">
                  <TabsTrigger value="phone" className="flex-1 rounded-lg py-2.5 text-sm border border-white/5 data-[state=active]:border-white/10 data-[state=active]:bg-white/5"><Phone className="h-4 w-4 mr-2" />手机号</TabsTrigger>
                  <TabsTrigger value="email" className="flex-1 rounded-lg py-2.5 text-sm border border-white/5 data-[state=active]:border-white/10 data-[state=active]:bg-white/5"><Mail className="h-4 w-4 mr-2" />邮箱</TabsTrigger>
                </TabsList>
                <TabsContent value="phone" className="space-y-4">
                  <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50 focus:ring-[#6366f1]/20" placeholder="请输入手机号" value={phone} onChange={e => setPhone(e.target.value)} />
                  <div className="flex gap-3">
                    <Input className="h-12 flex-1 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)} />
                    <Button variant="outline" onClick={sendCode} disabled={countdown > 0} className="h-12 shrink-0 border-white/10 hover:bg-white/5 rounded-xl px-6">{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button>
                  </div>
                  <Button className="w-full h-12 gap-1.5 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-medium rounded-xl shadow-lg shadow-[#6366f1]/20 hover:shadow-xl hover:shadow-[#6366f1]/30 transition-all active:scale-[0.98]" onClick={() => handleCodeLogin("phone")} disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4" />登录</>}
                  </Button>
                </TabsContent>
                <TabsContent value="email" className="space-y-4">
                  <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" type="email" placeholder="请输入邮箱" value={email} onChange={e => setEmail(e.target.value)} />
                  <div className="flex gap-3">
                    <Input className="h-12 flex-1 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)} />
                    <Button variant="outline" onClick={sendCode} disabled={countdown > 0} className="h-12 shrink-0 border-white/10 hover:bg-white/5 rounded-xl px-6">{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button>
                  </div>
                  <Button className="w-full h-12 gap-1.5 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-medium rounded-xl shadow-lg shadow-[#6366f1]/20 hover:shadow-xl hover:shadow-[#6366f1]/30 transition-all active:scale-[0.98]" onClick={() => handleCodeLogin("email")} disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4" />登录</>}
                  </Button>
                </TabsContent>
              </Tabs>
            </TabsContent>

            <TabsContent value="password" className="space-y-4">
              <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" placeholder="手机号或邮箱" value={account} onChange={e => setAccount(e.target.value)} />
              <Input className="h-12 bg-secondary/50 border-white/5 rounded-xl focus:border-[#6366f1]/50" type="password" placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} />
              <Button className="w-full h-12 gap-1.5 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-medium rounded-xl shadow-lg shadow-[#6366f1]/20 hover:shadow-xl hover:shadow-[#6366f1]/30 transition-all active:scale-[0.98]" onClick={handlePasswordLogin} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4" />登录</>}
              </Button>
            </TabsContent>
          </Tabs>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            还没有账号？{" "}
            <Link href="/register" className="text-[#6366f1] font-medium hover:underline underline-offset-4">立即注册</Link>
          </div>

          <Link href="/" className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-white mt-6 transition-colors">
            <ArrowLeft className="h-4 w-4" />返回首页
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
