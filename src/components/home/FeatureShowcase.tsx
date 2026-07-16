"use client";

import { motion } from "framer-motion";
import { Video, LayoutTemplate, Wand2, Cpu, ArrowUpRight } from "lucide-react";

const features = [
  { icon: Video, title: "AI 视频生成", desc: "支持文生视频、图生视频，接入 Seedance/可灵/即梦/通义万相顶级模型。", color: "from-[var(--brand-g1)] to-[var(--brand-g2)]", bgGrad: "from-[var(--brand-g1)]/10 to-[var(--brand-g2)]/5" },
  { icon: LayoutTemplate, title: "电商模板库", desc: "50+ 精选电商场景模板，覆盖服装、美妆、食品、3C、家居全品类。", color: "from-cyan-500 to-teal-400", bgGrad: "from-cyan-500/10 to-teal-400/5" },
  { icon: Wand2, title: "一键智能套用", desc: "上传素材 → 选模板 → AI 自动生成，无需专业剪辑技能，3 分钟搞定。", color: "from-[var(--brand-accent)] to-amber-400", bgGrad: "from-[var(--brand-accent)]/10 to-amber-400/5" },
  { icon: Cpu, title: "多模型灵活切换", desc: "平台自动推荐最优模型，也可手动选择，灵活控制成本与效果。", color: "from-[var(--brand-g2)] to-emerald-400", bgGrad: "from-[var(--brand-g2)]/10 to-emerald-400/5" },
];

export function FeatureShowcase() {
  return (
    <section className="py-24 md:py-32 relative">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:60px_60px] pointer-events-none" />
      <div className="container mx-auto px-4 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
          <span className="text-sm font-medium text-primary tracking-wider uppercase mb-4 block">AI Capabilities</span>
          <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">强大的<span className="gradient-text-warm"> AI 应用能力</span></h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">从图像生成到视频制作，一站式 AI 创作平台</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.div key={f.title} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.45 }} whileHover={{ y: -6 }} className="group relative">
                <div className="relative h-full rounded-2xl p-6 bg-card border border-white/5 hover:border-white/10 transition-colors duration-300 overflow-hidden">
                  <div className={`absolute top-0 left-6 right-6 h-px bg-gradient-to-r ${f.color} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                  <div className={`absolute inset-0 bg-gradient-to-br ${f.bgGrad} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />
                  <div className="relative z-10">
                    <div className={`inline-flex rounded-2xl p-3.5 mb-5 bg-gradient-to-br ${f.color}`}><Icon className="h-6 w-6 text-white" /></div>
                    <h3 className="font-semibold text-lg mb-3">{f.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-5">{f.desc}</p>
                    <div className="flex items-center gap-1.5 text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
                      了解更多 <ArrowUpRight className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
