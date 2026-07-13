"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Video, Play, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GenerationsPage() {
  const [list, setList] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<any>(null);
  useEffect(() => { fetch("/api/ai/tasks?pageSize=50").then(r => r.json()).then(d => setList(d.data || [])).catch(() => {}); }, []);

  const f = filter === "all" ? list : list.filter((g: any) => g.status === filter);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground text-sm">工作台</Link>
          <span className="text-muted-foreground">/</span>
          <h1 className="text-3xl font-bold">生成记录</h1>
        </div>

        <div className="flex gap-2 mb-6">
          {[{v:"all",l:"全部"},{v:"completed",l:"已完成"},{v:"processing",l:"处理中"},{v:"failed",l:"失败"}].map(x => (
            <Button key={x.v} variant={filter===x.v?"default":"outline"} size="sm" onClick={() => setFilter(x.v)}>{x.l}</Button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 列表 */}
          <div className="lg:col-span-1 space-y-3 max-h-[70vh] overflow-y-auto">
            {f.map((g: any) => (
              <button
                key={g.id}
                onClick={() => g.status === "completed" && g.outputVideoUrl && setSelected(g)}
                className={`w-full text-left flex items-center justify-between p-4 rounded-xl border transition-all ${
                  g.status === "completed" && g.outputVideoUrl
                    ? "hover:border-primary/30 hover:bg-primary/5 cursor-pointer"
                    : "bg-card"
                } ${selected?.id === g.id ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20" : "bg-card"}`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-16 h-10 rounded-lg bg-secondary flex items-center justify-center">
                    {g.status === "completed" && g.outputVideoUrl ? (
                      <Play className="h-4 w-4 text-primary" />
                    ) : g.status === "processing" ? (
                      <Loader2 className="h-4 w-4 text-yellow-400 animate-spin" />
                    ) : (
                      <Video className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{g.type === "text2video" ? "文生视频" : "图生视频"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleString("zh-CN")}</p>
                    <p className="text-xs text-muted-foreground">-{g.creditsCost}积分</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  g.status === "completed" ? "bg-green-500/10 text-green-400" :
                  g.status === "processing" ? "bg-yellow-500/10 text-yellow-400" :
                  "bg-red-500/10 text-red-400"
                }`}>
                  {g.status === "completed" ? "已完成" : g.status === "processing" ? "处理中" : "失败"}
                </span>
              </button>
            ))}
            {f.length === 0 && <div className="text-center py-20 text-muted-foreground col-span-full"><p>暂无生成记录</p></div>}
          </div>

          {/* 视频预览 */}
          <div className="lg:col-span-2">
            {selected ? (
              <div className="rounded-xl border bg-card overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <div>
                    <p className="font-medium">{selected.type === "text2video" ? "文生视频" : "图生视频"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(selected.createdAt).toLocaleString("zh-CN")}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setSelected(null)}><X className="h-4 w-4" /></Button>
                </div>
                <div className="aspect-video bg-black flex items-center justify-center">
                  <video
                    src={selected.outputVideoUrl}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                    onError={(e) => { (e.target as HTMLVideoElement).style.display = "none"; }}
                  />
                </div>
                <div className="p-3 flex items-center gap-3">
                  <a href={selected.outputVideoUrl} download className="text-sm text-primary hover:underline">下载视频</a>
                  <span className="text-xs text-muted-foreground">{selected.status}</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[300px] text-muted-foreground text-sm border rounded-xl bg-card/50">
                点击左侧已完成的记录播放视频
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
