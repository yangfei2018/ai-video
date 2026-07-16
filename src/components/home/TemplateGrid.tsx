"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, Eye, TrendingUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const categories = ["全部", "服饰时尚", "美妆护肤", "食品饮料", "3C数码", "家居生活", "运动户外"];
const templates = [
  { id: "1", title: "夏季连衣裙展示", category: "服饰时尚", type: "商品展示", views: "2.3", gradient: "from-[var(--brand-g1)]/20 to-[var(--brand-g2)]/20" },
  { id: "2", title: "护肤品成分解析", category: "美妆护肤", type: "知识科普", views: "1.8", gradient: "from-pink-500/20 to-rose-600/20" },
  { id: "3", title: "零食开箱测评", category: "食品饮料", type: "UGC种草", views: "3.5", gradient: "from-amber-500/20 to-orange-600/20" },
  { id: "4", title: "无线耳机体验", category: "3C数码", type: "产品测评", views: "1.2", gradient: "from-slate-500/20 to-gray-600/20" },
  { id: "5", title: "北欧风家居好物", category: "家居生活", type: "好物推荐", views: "2.1", gradient: "from-emerald-500/20 to-teal-600/20" },
  { id: "6", title: "瑜伽服运动穿搭", category: "运动户外", type: "穿搭展示", views: "1.6", gradient: "from-blue-500/20 to-cyan-600/20" },
  { id: "7", title: "口红试色合集", category: "美妆护肤", type: "产品对比", views: "4.2", gradient: "from-rose-500/20 to-pink-600/20" },
  { id: "8", title: "智能手表评测", category: "3C数码", type: "产品测评", views: "2.7", gradient: "from-indigo-500/20 to-blue-600/20" },
];

export function TemplateGrid() {
  const [activeCategory, setActiveCategory] = useState("全部");
  const filtered = activeCategory === "全部" ? templates : templates.filter((t) => t.category === activeCategory);

  return (
    <section className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
          <span className="text-sm font-medium text-primary tracking-wider uppercase mb-4 block">Template Library</span>
          <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">
            精选<span className="gradient-text-warm"> 电商视频模板</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">覆盖全品类电商场景，节日促销、新品发布、日常种草一应俱全</p>
        </motion.div>

        <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
          {categories.map((cat) => (
            <button key={cat} onClick={() => setActiveCategory(cat)} className={cn(
              "px-5 py-2.5 text-sm font-medium rounded-xl transition-all duration-200",
              activeCategory === cat
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-white/5"
            )}>{cat}</button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((t, i) => (
            <motion.div
              key={t.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.05 }} whileHover={{ y: -4 }}
            >
              <Link href={`/templates/${t.id}`}>
                <div className="group rounded-2xl border border-white/5 bg-card hover:border-white/10 hover:shadow-xl transition-all duration-300 overflow-hidden">
                  <div className={`relative aspect-video bg-gradient-to-br ${t.gradient} flex items-center justify-center`}>
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/10">
                        <Play className="h-6 w-6 text-white fill-white ml-0.5" />
                      </div>
                    </div>
                    <Sparkles className="h-8 w-8 text-white/30" />
                  </div>
                  <div className="p-5">
                    <Badge variant="secondary" className="text-xs mb-3 bg-white/5">{t.type}</Badge>
                    <h3 className="font-medium text-sm mb-3">{t.title}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Eye className="h-3.5 w-3.5" />{t.views}万次使用
                    </div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Button variant="outline" size="lg" className="border-white/10 hover:bg-white/5" asChild>
            <Link href="/templates">查看全部模板 →</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
