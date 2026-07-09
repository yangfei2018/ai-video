"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GenerationsPage() {
  const [list, setList] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  useEffect(() => { fetch("/api/ai/tasks?pageSize=50").then(r => r.json()).then(d => setList(d.data || [])).catch(() => {}); }, []);
  const f = filter === "all" ? list : list.filter((g: any) => g.status === filter);
  return (<div className="min-h-screen bg-background"><div className="container mx-auto px-4 py-8">
    <div className="flex items-center gap-3 mb-6"><Link href="/dashboard" className="text-muted-foreground hover:text-foreground text-sm">工作台</Link><span className="text-muted-foreground">/</span><h1 className="text-3xl font-bold">生成记录</h1></div>
    <div className="flex gap-2 mb-6">{[{v:"all",l:"全部"},{v:"completed",l:"已完成"},{v:"processing",l:"处理中"},{v:"failed",l:"失败"}].map(x => (<Button key={x.v} variant={filter===x.v?"default":"outline"} size="sm" onClick={() => setFilter(x.v)}>{x.l}</Button>))}</div>
    <div className="space-y-3">{f.map((g: any) => (<div key={g.id} className="flex items-center justify-between p-4 rounded-xl border bg-card"><div className="flex items-center gap-4"><div className="w-16 h-10 rounded-lg bg-secondary flex items-center justify-center"><Video className="h-4 w-4 text-muted-foreground"/></div><div><p className="text-sm font-medium">{g.type === "text2video" ? "文生视频" : "图生视频"}</p><p className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleString("zh-CN")}</p></div></div><span className="text-xs text-muted-foreground">-{g.creditsCost}积分</span></div>))}</div>
    {f.length === 0 && <div className="text-center py-20 text-muted-foreground"><p>暂无生成记录</p></div>}
  </div></div>);
}
