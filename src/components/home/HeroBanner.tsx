"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Play, Sparkles, Zap, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function HeroBanner() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  return (
    <section ref={ref} className="relative min-h-[90vh] flex items-center overflow-hidden bg-background pt-16">
      {/* 动态渐变网格背景 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* 主光晕 */}
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.7, 0.5] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] rounded-full"
          style={{ background: "radial-gradient(circle, hsl(263 85% 65% / 0.15) 0%, transparent 70%)" }}
        />
        {/* 次光晕 */}
        <motion.div
          animate={{ scale: [1.1, 1, 1.1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 -right-1/4 w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, hsl(326 100% 65% / 0.1) 0%, transparent 70%)" }}
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] rounded-full"
          style={{ background: "radial-gradient(circle, hsl(190 80% 60% / 0.08) 0%, transparent 70%)" }}
        />
        {/* 网格线装饰 */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:80px_80px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,black_40%,transparent_70%)]" />
      </div>

      <motion.div style={{ y, opacity }} className="container mx-auto px-4 relative z-10">
        <div className="text-center max-w-5xl mx-auto">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
          >
            <Badge className="mb-8 px-5 py-2.5 text-sm gap-2 glass border-primary/20">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-muted-foreground">接入</span>
              <span className="font-medium text-foreground">Seedance</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-medium text-foreground">可灵</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-medium text-foreground">即梦</span>
              <span className="text-muted-foreground">·</span>
              <span className="font-medium text-foreground">通义万相</span>
            </Badge>
          </motion.div>

          {/* 主标题 */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8 leading-[1.1]"
          >
            <span className="text-foreground">用 AI </span>
            <span className="gradient-text">重新定义</span>
            <br />
            <span className="text-foreground">视频创作</span>
          </motion.h1>

          {/* 副标题 */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            AI 驱动的电商视频生成平台，上传素材 → 选择模板 →
            <span className="text-foreground font-semibold"> 3 分钟出片</span>
            ，效率提升
            <span className="text-foreground font-semibold"> 500 倍</span>
          </motion.p>

          {/* CTA 按钮 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 justify-center mb-16"
          >
            <Button size="lg" className="text-base h-14 px-10 gap-2 glow text-base" asChild>
              <Link href="/create">
                <Zap className="h-5 w-5" />
                立即开始创作
                <ArrowRight className="h-5 w-5" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" className="text-base h-14 px-10 gap-2 border-white/10 hover:bg-white/5" asChild>
              <Link href="/templates">
                <Play className="h-5 w-5" />
                浏览模板
              </Link>
            </Button>
          </motion.div>

          {/* 数据指标 */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4"
          >
            {[
              { value: "50+", label: "精选模板", icon: Star },
              { value: "4", label: "顶级 AI 模型" },
              { value: "3 分钟", label: "快速出片" },
              { value: "500x", label: "效率提升" },
            ].map((item, i) => (
              <div key={item.label} className="flex items-center gap-3">
                {item.icon && <item.icon className="h-4 w-4 text-amber-500 fill-amber-500" />}
                <span className="text-2xl font-bold text-foreground">{item.value}</span>
                <span className="text-sm text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </motion.div>

      {/* 底部渐变过渡 */}
      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-background to-transparent pointer-events-none" />
    </section>
  );
}
