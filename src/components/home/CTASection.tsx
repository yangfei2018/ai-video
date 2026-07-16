"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Gift, Zap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative rounded-3xl overflow-hidden"
        >
          {/* 动态渐变背景 */}
          <div
            className="absolute inset-0 animate-gradient"
            style={{
              background:
                "linear-gradient(135deg, #0a2a28 0%, #124038 35%, #1a3a28 65%, #0c2020 100%)",
            }}
          />
          <div
            className="absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(ellipse 70% 60% at 30% 20%, rgb(32 240 216 / 0.35), transparent 55%), radial-gradient(ellipse 50% 50% at 80% 80%, rgb(138 255 192 / 0.22), transparent 50%), radial-gradient(ellipse 40% 40% at 60% 40%, rgb(255 176 96 / 0.12), transparent 45%)",
            }}
          />

          {/* 装饰层 */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/8 blur-3xl" />
            <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-white/6 blur-3xl" />
            <div className="absolute top-1/2 left-1/3 w-32 h-32 rounded-full bg-white/4 blur-2xl" />
            {/* 网格纹理 */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] opacity-50" />
          </div>

          {/* 内容 */}
          <div className="relative z-10 px-8 py-16 md:px-16 md:py-24 text-center max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 border border-white/10 text-white/80 text-sm mb-8">
                <Sparkles className="h-3.5 w-3.5" />
                免费体验，无需绑定信用卡
              </div>

              <h2 className="text-3xl md:text-5xl font-bold mb-6 text-white tracking-tight">
                准备好开始了吗？
              </h2>
              <p className="text-white/70 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
                注册即送
                <span className="font-bold text-white text-xl mx-1">20 积分</span>
                ，每日登录再领
                <span className="font-bold text-white text-xl mx-1">5 积分</span>
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
                <Button size="lg" className="btn-brand text-base h-14 px-10 gap-2 border-0 glow" asChild>
                  <Link href="/create">
                    <Zap className="h-5 w-5" />
                    免费开始创作
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="text-base h-14 px-10 gap-2 border-white/20 text-white hover:bg-white/10 hover:border-white/30" asChild>
                  <Link href="/pricing">
                    <Gift className="h-5 w-5" />
                    查看积分方案
                  </Link>
                </Button>
              </div>

              {/* 信任标签 */}
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-white/50">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  生成内容版权归你
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  所有模板素材有正式授权
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  支持商业用途
                </span>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
