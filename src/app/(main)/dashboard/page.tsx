"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Video, Zap, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function DashboardPage() {
  const [credits, setCredits] = useState(0);
  const [recent, setRecent] = useState<any[]>([]);
  useEffect(() => {
    async function f() {
      try {
        const [tR, cR] = await Promise.all([fetch("/api/ai/tasks?pageSize=5"), fetch("/api/user/credits")]);
        if (tR.ok) setRecent((await tR.json()).data || []);
        if (cR.ok) setCredits((await cR.json()).data?.balance || 0);
      } catch {}
    }
    f();
  }, []);
  return (<div className="min-h-screen bg-background"><div className="container mx-auto px-4 py-8">
    <h1 className="text-3xl font-bold mb-2">工作台</h1><p className="text-muted-foreground mb-8">生成记录与素材管理</p>
    <div className="flex gap-3 mb-8">
      <Button asChild><Link href="/create"><Zap className="h-4 w-4 mr-1.5"/>立即创作</Link></Button>
      <Button variant="outline" asChild><Link href="/pricing">购买积分</Link></Button>
    </div>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between"><CardTitle>最近生成</CardTitle><Button variant="ghost" size="sm" asChild><Link href="/dashboard/generations">查看全部<ArrowRight className="h-3.5 w-3.5 ml-1"/></Link></Button></CardHeader>
      <CardContent>
        {recent.length > 0 ? recent.map((g: any) => (<div key={g.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 mb-2"><div className="flex items-center gap-3"><div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center"><Video className="h-4 w-4 text-primary"/></div><div><p className="text-sm font-medium">{g.type === "text2video" ? "文生视频" : "图生视频"}</p><p className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleString("zh-CN")}</p></div></div><span className="text-xs text-muted-foreground mr-3">-{g.creditsCost}积分</span></div>)) : <div className="text-center py-12 text-muted-foreground"><Video className="h-12 w-12 mx-auto mb-3 opacity-30"/><p>还没有生成记录</p><Button size="sm" variant="outline" className="mt-2" asChild><Link href="/create">开始创作</Link></Button></div>}
      </CardContent>
    </Card>
  </div></div>);
}
