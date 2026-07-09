"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { signIn } from "next-auth/react";
import { Video, Mail, Phone, ArrowLeft, Loader2, Sparkles } from "lucide-react";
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
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 pt-20">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[400px] rounded-full bg-primary/5 blur-3xl" />
      </div>
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md relative z-10">
        <Link href="/" className="flex items-center justify-center gap-2.5 mb-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-purple-500 shadow-lg shadow-primary/20"><Video className="h-5 w-5 text-white" /></div>
          <span className="font-bold text-xl gradient-text-warm">AI Video Studio</span>
        </Link>
        <div className="rounded-2xl bg-card border border-white/5 shadow-xl p-8">
          <h1 className="text-2xl font-bold text-center mb-1">欢迎回来</h1>
          <p className="text-muted-foreground text-center text-sm mb-8">登录你的账号开始创作</p>
          <Tabs defaultValue="code">
            <TabsList className="w-full mb-6 bg-secondary p-1 rounded-xl"><TabsTrigger value="code" className="flex-1 rounded-lg data-[state=active]:bg-card">验证码</TabsTrigger><TabsTrigger value="password" className="flex-1 rounded-lg data-[state=active]:bg-card">密码</TabsTrigger></TabsList>
            <TabsContent value="code" className="space-y-4">
              <Tabs defaultValue="phone">
                <TabsList className="w-full mb-4 bg-secondary/50 p-1 rounded-lg"><TabsTrigger value="phone" className="flex-1 rounded-md text-xs data-[state=active]:bg-card"><Phone className="h-3.5 w-3.5 mr-1"/>手机号</TabsTrigger><TabsTrigger value="email" className="flex-1 rounded-md text-xs data-[state=active]:bg-card"><Mail className="h-3.5 w-3.5 mr-1"/>邮箱</TabsTrigger></TabsList>
                <TabsContent value="phone" className="space-y-4">
                  <Input className="bg-secondary/50 border-white/5" placeholder="请输入手机号" value={phone} onChange={e => setPhone(e.target.value)} />
                  <div className="flex gap-2"><Input className="bg-secondary/50 border-white/5" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)} /><Button variant="outline" onClick={sendCode} disabled={countdown > 0} className="shrink-0 border-white/10">{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button></div>
                  <Button className="w-full gap-1.5 bg-gradient-to-r from-primary to-purple-500" onClick={() => handleCodeLogin("phone")} disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}<Sparkles className="h-4 w-4"/>登录</Button>
                </TabsContent>
                <TabsContent value="email" className="space-y-4">
                  <Input className="bg-secondary/50 border-white/5" type="email" placeholder="请输入邮箱" value={email} onChange={e => setEmail(e.target.value)} />
                  <div className="flex gap-2"><Input className="bg-secondary/50 border-white/5" placeholder="验证码" value={code} onChange={e => setCode(e.target.value)} /><Button variant="outline" onClick={sendCode} disabled={countdown > 0} className="shrink-0 border-white/10">{countdown > 0 ? `${countdown}s` : "获取验证码"}</Button></div>
                  <Button className="w-full gap-1.5 bg-gradient-to-r from-primary to-purple-500" onClick={() => handleCodeLogin("email")} disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}<Sparkles className="h-4 w-4"/>登录</Button>
                </TabsContent>
              </Tabs>
            </TabsContent>
            <TabsContent value="password" className="space-y-4">
              <Input className="bg-secondary/50 border-white/5" placeholder="手机号或邮箱" value={account} onChange={e => setAccount(e.target.value)} />
              <Input className="bg-secondary/50 border-white/5" type="password" placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} />
              <Button className="w-full gap-1.5 bg-gradient-to-r from-primary to-purple-500" onClick={handlePasswordLogin} disabled={loading}>{loading && <Loader2 className="h-4 w-4 animate-spin" />}<Sparkles className="h-4 w-4"/>登录</Button>
            </TabsContent>
          </Tabs>
          <div className="mt-6 text-center text-sm text-muted-foreground">还没有账号？ <Link href="/register" className="text-primary font-medium hover:underline">立即注册</Link></div>
        </div>
        <Link href="/" className="flex items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground mt-6 transition-colors"><ArrowLeft className="h-3.5 w-3.5"/>返回首页</Link>
      </motion.div>
    </div>
  );
}
