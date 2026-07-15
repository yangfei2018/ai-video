"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Video, Image, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([]);
  useEffect(() => { fetch("/api/user/assets?pageSize=50").then(r => r.json()).then(d => setAssets(d.data || [])).catch(() => {}); }, []);
  return (<div className="min-h-screen bg-background"><div className="container mx-auto px-4 py-8">
    <div className="flex items-center gap-3 mb-6"><Link href="/dashboard" className="text-muted-foreground hover:text-foreground text-sm">工作台</Link><span className="text-muted-foreground">/</span><h1 className="text-3xl font-bold">我的素材</h1></div>
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-8">{assets.map((a: any) => {
      const thumb = a.thumbnailUrl || (a.type === "image" ? a.url : null);
      return (
        <div key={a.id} className="group rounded-xl border bg-card overflow-hidden hover:shadow-md">
          <div className="aspect-square bg-secondary flex items-center justify-center">
            {thumb ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb} alt="" className="w-full h-full object-cover"/>
            ) : a.type === "video" ? (
              <Video className="h-8 w-8 text-muted-foreground opacity-30"/>
            ) : (
              <Image className="h-8 w-8 text-muted-foreground opacity-30"/>
            )}
          </div>
          <div className="p-3">
            <p className="text-xs truncate">{a.type === "video" ? "视频" : "图片"}</p>
            <p className="text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleDateString("zh-CN")}</p>
          </div>
        </div>
      );
    })}</div>
    {assets.length === 0 && (
      <div className="text-center py-20 text-muted-foreground mt-8">
        <Image className="h-12 w-12 mx-auto mb-3 opacity-30"/>
        <p className="mb-2">素材库还是空的</p>
        <div className="flex justify-center gap-2">
          <Button size="sm" variant="outline" asChild><Link href="/create">去生成视频</Link></Button>
          <Button size="sm" variant="outline" asChild><Link href="/create/image">去生成图片</Link></Button>
        </div>
      </div>
    )}
  </div></div>);
}
