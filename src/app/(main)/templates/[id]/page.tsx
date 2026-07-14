"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Play, ArrowLeft, Zap, Check, Loader2, Clock, Grid3X3, Clapperboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface TemplateDetail {
  id: string;
  title: string;
  description?: string | null;
  tags: string[];
  thumbnailUrl?: string | null;
  previewVideoUrl?: string | null;
  usageCount: number;
  config: { type?: string; duration?: number; aspectRatio?: string; scriptSkeleton?: string };
  category?: { name: string; slug: string } | null;
}

export default function TemplateDetailPage() {
  const { id } = useParams();
  const [tpl, setTpl] = useState<TemplateDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/templates/${id}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }) => setTpl(data))
      .catch(() => setTpl(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (!tpl) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">模板不存在或已下架</p>
        <Button variant="outline" asChild><Link href="/templates"><ArrowLeft className="h-4 w-4 mr-1" />返回模板市场</Link></Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <Link href="/templates" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-3.5 w-3.5" />返回模板市场
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="relative aspect-video rounded-xl bg-gradient-to-br from-purple-200 to-pink-300 flex items-center justify-center overflow-hidden">
              {tpl.previewVideoUrl ? (
                <video src={tpl.previewVideoUrl} controls poster={tpl.thumbnailUrl || undefined} className="w-full h-full object-cover" />
              ) : (
                <>
                  {tpl.thumbnailUrl && <img src={tpl.thumbnailUrl} alt={tpl.title} className="absolute inset-0 w-full h-full object-cover" />}
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 shadow-lg relative">
                    <Play className="h-6 w-6 fill-foreground ml-1" />
                  </div>
                </>
              )}
            </div>
            <div className="mt-6">
              <div className="flex items-center gap-3 mb-3 flex-wrap">
                {tpl.config?.type && <Badge>{tpl.config.type}</Badge>}
                {tpl.category && <Badge variant="secondary">{tpl.category.name}</Badge>}
                <span className="text-sm text-muted-foreground">{(tpl.usageCount / 10000).toFixed(1)}万次使用</span>
              </div>
              <h1 className="text-2xl font-bold mb-3">{tpl.title}</h1>
              <p className="text-muted-foreground mb-4">{tpl.description || "适用于电商商品展示，AI 自动生成多角度展示视频。"}</p>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-6">
                {tpl.config?.duration && <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{tpl.config.duration}s</span>}
                {tpl.config?.aspectRatio && <span className="flex items-center gap-1"><Grid3X3 className="h-3.5 w-3.5" />{tpl.config.aspectRatio}</span>}
              </div>
              {tpl.config?.scriptSkeleton && (
                <div className="rounded-xl border bg-card p-4">
                  <div className="flex items-center gap-1.5 text-sm font-medium mb-2"><Clapperboard className="h-4 w-4 text-primary" />精品分镜骨架</div>
                  <p className="text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed">{tpl.config.scriptSkeleton}</p>
                </div>
              )}
            </div>
          </div>
          <div className="lg:col-span-1">
            <div className="sticky top-20 bg-card border rounded-xl p-6">
              <h3 className="font-semibold text-lg mb-4">使用此模板</h3>
              <p className="text-sm text-muted-foreground mb-6">进入创作页后自动应用模板的时长、比例与分镜骨架，上传商品图即可生成同款视频。</p>
              <Button size="lg" className="w-full gap-1.5" asChild>
                <Link href={`/create?template=${tpl.id}`}><Zap className="h-4 w-4" />使用模板生成</Link>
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
