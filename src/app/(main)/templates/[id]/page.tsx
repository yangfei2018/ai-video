"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Play, ArrowLeft, Zap, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function TemplateDetailPage() {
  const { id } = useParams();
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <Link href="/templates" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-3.5 w-3.5" />返回模板市场
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="aspect-video rounded-xl bg-gradient-to-br from-purple-200 to-pink-300 flex items-center justify-center">
              <button className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 shadow-lg hover:scale-105 transition-transform">
                <Play className="h-6 w-6 fill-foreground ml-1" />
              </button>
            </div>
            <div className="mt-6">
              <div className="flex items-center gap-3 mb-3">
                <Badge>商品展示</Badge><Badge variant="secondary">服饰时尚</Badge>
                <span className="text-sm text-muted-foreground">2.3万次使用</span>
              </div>
              <h1 className="text-2xl font-bold mb-3">夏季连衣裙展示模板</h1>
              <p className="text-muted-foreground mb-6">适用于电商服装类商品展示，支持上传模特图或商品图，AI自动生成多角度展示视频。</p>
            </div>
          </div>
          <div className="lg:col-span-1">
            <div className="sticky top-20 bg-card border rounded-xl p-6">
              <h3 className="font-semibold text-lg mb-4">使用此模板</h3>
              <div className="border-2 border-dashed rounded-lg p-6 text-center text-sm text-muted-foreground mb-6 hover:border-primary/50 cursor-pointer">
                点击或拖拽上传<br /><span className="text-xs">JPG/PNG, 最大10MB</span>
              </div>
              <Button size="lg" className="w-full gap-1.5" asChild>
                <Link href="/create"><Zap className="h-4 w-4" />使用模板生成</Link>
              </Button>
              <div className="mt-6 space-y-2">
                {["无需专业剪辑技能","3分钟快速出片","生成内容版权归你"].map(t=>(
                  <div key={t} className="flex items-center gap-2 text-sm text-muted-foreground"><Check className="h-3.5 w-3.5 text-emerald-500" />{t}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
