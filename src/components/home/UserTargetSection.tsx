"use client";

import { motion } from "framer-motion";
import { Users, Store, Building2, GraduationCap, Check } from "lucide-react";

const targets = [
  { icon: Users, title: "内容创作者", desc: "快速产出爆款内容，降低创作成本", points: ["50+ 模板库即取即用", "一键复制 3 分钟出片", "多风格适配多平台分发"], color: "from-[var(--brand-g1)]/20 to-[var(--brand-g2)]/20", iconColor: "text-[var(--brand-active)]" },
  { icon: Store, title: "电商卖家", desc: "批量制作商品推广视频，提升店铺转化", points: ["全品类电商模板覆盖", "智能商品分析", "低成本高效转化"], color: "from-blue-500/20 to-cyan-600/20", iconColor: "text-blue-400" },
  { icon: Building2, title: "企业用户", desc: "统一品牌风格，批量制作标准化物料", points: ["品牌自定义模板", "视觉一致性保障", "全球市场适配"], color: "from-amber-500/20 to-orange-600/20", iconColor: "text-amber-400" },
  { icon: GraduationCap, title: "教育/学生", desc: "课程推广、教学视频快速制作", points: ["AI 剪辑降低门槛", "快速生成教学视频", "多语言配音字幕"], color: "from-emerald-500/20 to-teal-600/20", iconColor: "text-emerald-400" },
];

export function UserTargetSection() {
  return (
    <section className="py-24 md:py-32 relative">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/50 to-transparent pointer-events-none" />
      <div className="container mx-auto px-4 relative">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
          <span className="text-sm font-medium text-primary tracking-wider uppercase mb-4 block">Target Users</span>
          <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">谁在使用 AI Video Studio？</h2>
          <p className="text-muted-foreground text-lg">无论你是谁，都能在这里找到适合的 AI 视频解决方案</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {targets.map((t, i) => {
            const Icon = t.icon;
            return (
              <motion.div
                key={t.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                transition={{ delay: i * 0.1 }} whileHover={{ y: -4 }}
                className="group rounded-2xl p-6 bg-card border border-white/5 hover:border-white/10 hover:shadow-lg transition-all duration-300"
              >
                <div className={`inline-flex rounded-xl p-3 mb-5 bg-gradient-to-br ${t.color}`}>
                  <Icon className={`h-5 w-5 ${t.iconColor}`} />
                </div>
                <h3 className="font-semibold text-lg mb-2">{t.title}</h3>
                <p className="text-sm text-muted-foreground mb-5">{t.desc}</p>
                <ul className="space-y-2.5">
                  {t.points.map((p) => (
                    <li key={p} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Check className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
