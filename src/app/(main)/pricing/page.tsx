"use client";

import { motion } from "framer-motion";
import { Check, Gift, Star, ArrowRight, Zap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const plans = [
  {name:"免费体验",price:"¥0",credits:"注册即送 20 积分",features:["注册赠送 20 积分","每日登录赠送 5 积分","支持全部 AI 模型","50+ 模板免费使用","生成历史保留 7 天"],cta:"免费注册",href:"/register",popular:false,accent:"from-gray-500 to-slate-500"},
  {name:"创作者",price:"¥49.9",period:"/月",credits:"200 积分/月",features:["每月 200 积分","无限模板使用","高清视频下载","优先队列处理","生成历史永久保留","去除水印"],cta:"立即订阅",href:"/pricing",popular:true,accent:"from-[var(--brand-g1)] to-[var(--brand-g2)]"},
  {name:"专业版",price:"¥99.9",period:"/月",credits:"500 积分/月",features:["每月 500 积分","包含创作者版全部","自定义品牌模板","API 接口调用","专属客服支持","批量生成任务"],cta:"立即订阅",href:"/pricing",popular:false,accent:"from-blue-500 to-cyan-500"},
  {name:"企业定制",price:"定制",credits:"不限积分",features:["无限积分","专属品牌模板设计","私有化部署选项","API 深度集成","7×24 技术保障","SLA 保障协议"],cta:"联系我们",href:"mailto:support@aivideo.studio",popular:false,accent:"from-amber-500 to-orange-500"},
];
const pkgs=[{credits:50,price:19.9,perUnit:"0.40"},{credits:150,price:49.9,perUnit:"0.33",popular:true,badge:"最受欢迎"},{credits:500,price:129,perUnit:"0.26"},{credits:1200,price:249,perUnit:"0.21",badge:"超值"}];

export default function PricingPage(){return(<div className="min-h-screen bg-background">
  <div className="relative pt-24 pb-16">
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] rounded-full bg-primary/5 blur-3xl" />
    </div>
    <div className="container mx-auto px-4 text-center relative">
      <motion.div initial={{opacity:0,y:20}} animate={{opacity:1,y:0}}>
        <span className="text-sm font-medium text-primary tracking-wider uppercase mb-4 block">Pricing</span>
        <h1 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">选择适合你的<span className="gradient-text-warm"> 方案</span></h1>
        <p className="text-muted-foreground text-lg">新用户注册即送 20 积分，每日登录再领 5 积分</p>
      </motion.div>
    </div>
  </div>

  <div className="container mx-auto px-4 pb-24">
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {plans.map((p,i)=>(<motion.div key={p.name} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} transition={{delay:i*0.08}} className={`relative rounded-2xl p-6 bg-card border transition-all duration-300 ${p.popular?"border-primary/50 ring-1 ring-primary/20 shadow-xl shadow-primary/5":"border-white/5 hover:border-white/10"}`}>
        {p.popular&&<div className="absolute -top-px left-6 right-6 h-px bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)]"/>}
        {p.popular&&<Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] border-0"><Sparkles className="h-3 w-3 mr-1"/>推荐</Badge>}
        <div className="text-center mb-8">
          <h3 className="font-semibold text-lg mb-3">{p.name}</h3>
          <div className="flex items-baseline justify-center gap-1"><span className="text-4xl font-bold">{p.price}</span>{p.period&&<span className="text-muted-foreground text-sm">{p.period}</span>}</div>
          <p className="text-xs text-muted-foreground mt-2">{p.credits}</p>
        </div>
        <ul className="space-y-3 mb-8">{p.features.map(f=>(<li key={f} className="flex items-start gap-2.5 text-sm text-muted-foreground"><Check className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0"/>{f}</li>))}</ul>
        <Button variant={p.popular?"default":"outline"} className={`w-full gap-1.5 ${p.popular?"bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] hover:from-primary/90 hover:to-purple-500/90 shadow-lg shadow-primary/20":""}`} asChild><a href={p.href}>{p.cta}<ArrowRight className="h-3.5 w-3.5"/></a></Button>
      </motion.div>))}
    </div>
  </div>

  <div className="py-24 border-t border-white/5">
    <div className="container mx-auto px-4">
      <motion.div initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} className="text-center mb-12">
        <span className="text-sm font-medium text-primary tracking-wider uppercase mb-4 block">Top Up</span>
        <h2 className="text-2xl md:text-4xl font-bold mb-3 tracking-tight">积分<span className="gradient-text-warm"> 充值</span></h2>
        <p className="text-muted-foreground">按需购买，永久有效，未使用可退款</p>
      </motion.div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
        {pkgs.map((p,i)=>(<motion.div key={p.credits} initial={{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*0.08}} className={`relative rounded-2xl p-6 bg-card border text-center transition-all duration-300 hover:-translate-y-1 ${p.popular?"border-primary/50 ring-1 ring-primary/20":"border-white/5 hover:border-white/10"}`}>
          {p.badge&&<Badge className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] border-0 text-xs">{p.badge}</Badge>}
          <div className="text-4xl font-bold gradient-text mb-2">{p.credits}</div>
          <p className="text-sm text-muted-foreground mb-1">积分</p>
          <p className="text-xs text-muted-foreground mb-5">¥{p.perUnit}/积分</p>
          <div className="text-2xl font-bold mb-5">¥{p.price}</div>
          <Button variant={p.popular?"default":"outline"} size="sm" className={`w-full ${p.popular?"bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)]":""}`}>立即购买</Button>
        </motion.div>))}
      </div>
    </div>
  </div>
</div>);}
