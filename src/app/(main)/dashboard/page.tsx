"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Video, Zap, ArrowRight, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

export default function DashboardPage() {
  const [credits, setCredits] = useState(0);
  const [recent, setRecent] = useState<any[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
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

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/ai/task/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "删除失败");
      }
      setRecent((prev: any[]) => prev.filter((g) => g.id !== deleteTarget.id));
      toast.success("已删除");
    } catch (e: any) {
      toast.error(e.message || "删除失败");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  return (<div className="min-h-screen bg-background"><div className="container mx-auto px-4 py-8">
    <h1 className="text-3xl font-bold mb-2">工作台</h1><p className="text-muted-foreground mb-8">生成记录与素材管理</p>
    <div className="flex gap-3 mb-8">
      <Button asChild><Link href="/create"><Zap className="h-4 w-4 mr-1.5"/>视频创作</Link></Button>
      <Button variant="outline" asChild><Link href="/create/image">图片创作</Link></Button>
      <Button variant="outline" asChild><Link href="/pricing">购买积分</Link></Button>
    </div>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between"><CardTitle>最近生成</CardTitle><Button variant="ghost" size="sm" asChild><Link href="/dashboard/generations">查看全部<ArrowRight className="h-3.5 w-3.5 ml-1"/></Link></Button></CardHeader>
      <CardContent>
        {recent.length > 0 ? recent.map((g: any) => {
          const label =
            g.type === "text2video" ? "文生视频" :
            g.type === "image2video" ? "图生视频" :
            g.type === "text2image" ? "文生图" :
            g.type === "image2image" ? "图生图" : g.type;
          return (
            <div key={g.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 mb-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center overflow-hidden">
                  {g.outputImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.outputImageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Video className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{new Date(g.createdAt).toLocaleString("zh-CN")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">-{g.creditsCost}积分</span>
                <Button variant="ghost" size="icon-sm" onClick={() => setDeleteTarget(g)} className="shrink-0">
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            </div>
          );
        }) : <div className="text-center py-12 text-muted-foreground"><Video className="h-12 w-12 mx-auto mb-3 opacity-30"/><p>还没有生成记录</p><Button size="sm" variant="outline" className="mt-2" asChild><Link href="/create">开始创作</Link></Button></div>}
      </CardContent>
    </Card>

    {/* 删除确认对话框 */}
    <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>确认删除</DialogTitle>
          <DialogDescription>
            此操作将永久删除该生成记录和视频文件，无法撤销。
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline">取消</Button>} />
          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
            {deleting ? "删除中..." : "确认删除"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div></div>);
}
