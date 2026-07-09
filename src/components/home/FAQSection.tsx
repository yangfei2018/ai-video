"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  { q: "什么是 AI Video Studio？", a: "AI Video Studio 是一个专注垂直行业的 AI 视频生成平台，集成 Seedance、可灵、即梦、通义万相等顶级 AI 模型，提供端到端的电商视频创作解决方案。无论你是内容创作者、电商卖家还是企业用户，都能在这里快速生成高质量营销视频。" },
  { q: "零基础也能生成视频吗？", a: "完全可以。只需三步：选择模板 → 上传素材 → 点击生成。AI 自动完成剪辑、配乐、字幕、配音等所有专业工作，无需任何视频制作经验。" },
  { q: "生成的视频能用于商业用途吗？", a: "可以。所有生成内容的版权归属用户，平台所有模板、BGM、字体均有正式商业授权，可用于 TikTok、抖音、淘宝、Amazon 等平台的商业推广。" },
  { q: "与传统视频制作相比有什么优势？", a: "传统制作需要团队、场地、拍摄、剪辑，一周才能出一条视频。AI Video Studio 10 分钟内即可生成多个视频方案，成本降低百倍，效率提升 500 倍以上。" },
  { q: "如何收费？支持退款吗？", a: "提供免费版（每日赠送积分）、会员版（月付/年付，无限生成）和企业定制版三种方案。积分可按需购买，永久有效，未消耗积分支持退款。" },
  { q: "支持哪些视频平台？", a: "支持所有主流平台：抖音/TikTok（竖版 9:16）、YouTube/B站（横版 16:9）、淘宝/Amazon（正方形 1:1）等，可根据平台自动调整视频比例和时长。" },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-24 md:py-32 relative">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/30 to-background pointer-events-none" />

      <div className="container mx-auto px-4 relative max-w-3xl">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-16">
          <span className="text-sm font-medium text-primary tracking-wider uppercase mb-4 block">FAQ</span>
          <h2 className="text-3xl md:text-5xl font-bold mb-4 tracking-tight">常见问题</h2>
          <p className="text-muted-foreground text-lg">关于 AI Video Studio 的常见疑问</p>
        </motion.div>

        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                "rounded-2xl border transition-all duration-300",
                openIndex === i
                  ? "border-primary/30 bg-card shadow-lg shadow-primary/5"
                  : "border-white/5 bg-card/50 hover:border-white/10"
              )}
            >
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-center justify-between p-5 text-left"
              >
                <span className="font-medium pr-4">{faq.q}</span>
                <ChevronDown className={cn("h-5 w-5 text-muted-foreground shrink-0 transition-transform duration-300", openIndex === i && "rotate-180 text-primary")} />
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">{faq.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
