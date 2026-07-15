"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Video, Play, X, Loader2, Trash2, Download, CheckSquare, Square, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

function typeLabel(type: string) {
  switch (type) {
    case "text2video":
      return "文生视频";
    case "image2video":
      return "图生视频";
    case "text2image":
      return "文生图";
    case "image2image":
      return "图生图";
    default:
      return type;
  }
}

function isImageType(type: string) {
  return type === "text2image" || type === "image2image";
}

function mediaUrl(g: any) {
  if (isImageType(g.type)) return g.outputImageUrl || g.thumbnailUrl;
  return g.outputVideoUrl;
}

export default function GenerationsPage() {
  const [list, setList] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "video" | "image">("all");
  const [selected, setSelected] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);

  useEffect(() => {
    const q = typeFilter === "all" ? "" : `&type=${typeFilter}`;
    fetch(`/api/ai/tasks?pageSize=50${q}`)
      .then((r) => r.json())
      .then((d) => setList(d.data || []))
      .catch(() => {});
  }, [typeFilter]);

  const f = filter === "all" ? list : list.filter((g: any) => g.status === filter);
  const selectable = f;
  const allSelected = selectable.length > 0 && selectable.every((g: any) => selectedIds.has(g.id));
  const someSelected = selectedIds.size > 0;

  function changeFilter(v: string) {
    setFilter(v);
    setSelectedIds(new Set());
  }

  function changeTypeFilter(v: "all" | "video" | "image") {
    setTypeFilter(v);
    setSelectedIds(new Set());
    setSelected(null);
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(selectable.map((g: any) => g.id)));
    }
  }

  function toggleOne(id: string) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/ai/task/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "删除失败");
      }
      setList((prev: any[]) => prev.filter((g) => g.id !== deleteTarget.id));
      if (selected?.id === deleteTarget.id) setSelected(null);
      selectedIds.delete(deleteTarget.id);
      setSelectedIds(new Set(selectedIds));
      toast.success("已删除");
    } catch (e: any) {
      toast.error(e.message || "删除失败");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  async function handleBatchDelete() {
    setBatchDeleting(true);
    const ids = Array.from(selectedIds);
    try {
      const res = await fetch("/api/ai/tasks", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "批量删除失败");
      setList((prev: any[]) => prev.filter((g) => !selectedIds.has(g.id)));
      if (selected && selectedIds.has(selected.id)) setSelected(null);
      toast.success(`已删除 ${data.count || ids.length} 条记录`);
      if (data.errors?.length) toast.error(`${data.errors.length} 条删除失败`);
    } catch (e: any) {
      toast.error(e.message || "批量删除失败");
    } finally {
      setBatchDeleting(false);
      setSelectedIds(new Set());
      setShowBatchDeleteDialog(false);
    }
  }

  async function handleBatchDownload() {
    setBatchDownloading(true);
    const toDownload = list.filter((g: any) => selectedIds.has(g.id) && mediaUrl(g));
    let success = 0;
    for (const g of toDownload) {
      const a = document.createElement("a");
      a.href = mediaUrl(g);
      a.download = "";
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      success++;
      await new Promise((r) => setTimeout(r, 500));
    }
    toast.success(`已触发 ${success} 个文件下载`);
    setSelectedIds(new Set());
    setBatchDownloading(false);
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/dashboard" className="text-muted-foreground hover:text-foreground text-sm">
            工作台
          </Link>
          <span className="text-muted-foreground">/</span>
          <h1 className="text-3xl font-bold">生成记录</h1>
        </div>

        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {(
            [
              { v: "all", l: "全部类型" },
              { v: "video", l: "视频" },
              { v: "image", l: "图片" },
            ] as const
          ).map((x) => (
            <Button
              key={x.v}
              variant={typeFilter === x.v ? "default" : "outline"}
              size="sm"
              onClick={() => changeTypeFilter(x.v)}
            >
              {x.l}
            </Button>
          ))}
          <span className="w-px h-5 bg-white/10 mx-1" />
          {[
            { v: "all", l: "全部" },
            { v: "completed", l: "已完成" },
            { v: "processing", l: "处理中" },
            { v: "failed", l: "失败" },
          ].map((x) => (
            <Button
              key={x.v}
              variant={filter === x.v ? "default" : "outline"}
              size="sm"
              onClick={() => changeFilter(x.v)}
            >
              {x.l}
            </Button>
          ))}
          {selectable.length > 0 && (
            <button
              onClick={toggleSelectAll}
              className="ml-auto flex items-center gap-1.5 text-xs text-white/50 hover:text-white/80 transition-colors"
            >
              {allSelected ? (
                <CheckSquare className="h-4 w-4 text-primary" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              全选
            </button>
          )}
        </div>

        {someSelected && (
          <div className="flex items-center gap-3 px-4 py-2.5 mb-3 rounded-lg bg-primary/10 border border-primary/20">
            <span className="text-sm font-medium text-primary">已选 {selectedIds.size} 项</span>
            <div className="flex gap-2 ml-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleBatchDownload}
                disabled={batchDownloading}
                className="gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                {batchDownloading ? "下载中..." : "批量下载"}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowBatchDeleteDialog(true)}
                className="gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                批量删除
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-3 max-h-[70vh] overflow-y-auto">
            {f.map((g: any) => {
              const url = mediaUrl(g);
              const image = isImageType(g.type);
              const canOpen = g.status === "completed" && url;
              return (
                <div key={g.id} className="relative group">
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(g.id)}
                      onChange={() => toggleOne(g.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 rounded border-white/30 bg-transparent accent-primary cursor-pointer opacity-60 group-hover:opacity-100 transition-opacity"
                    />
                  </div>
                  <button
                    onClick={() => canOpen && setSelected(g)}
                    className={`w-full text-left flex items-center justify-between p-4 rounded-xl border transition-all ${
                      canOpen
                        ? "hover:border-primary/30 hover:bg-primary/5 cursor-pointer"
                        : "bg-card"
                    } ${selected?.id === g.id ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20" : "bg-card"}`}
                    style={{ paddingLeft: "2.5rem" }}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-10 rounded-lg bg-secondary flex items-center justify-center overflow-hidden">
                        {g.status === "completed" && url && image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={url} alt="" className="w-full h-full object-cover" />
                        ) : g.status === "completed" && url ? (
                          <Play className="h-4 w-4 text-primary" />
                        ) : g.status === "processing" || g.status === "pending" ? (
                          <Loader2 className="h-4 w-4 text-yellow-400 animate-spin" />
                        ) : image ? (
                          <ImageIcon className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Video className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{typeLabel(g.type)}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(g.createdAt).toLocaleString("zh-CN")}
                        </p>
                        <p className="text-xs text-muted-foreground">-{g.creditsCost}积分</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          g.status === "completed"
                            ? "bg-green-500/10 text-green-400"
                            : g.status === "processing" || g.status === "pending"
                              ? "bg-yellow-500/10 text-yellow-400"
                              : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {g.status === "completed"
                          ? "已完成"
                          : g.status === "processing" || g.status === "pending"
                            ? "处理中"
                            : "失败"}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(g);
                        }}
                        className="shrink-0"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  </button>
                </div>
              );
            })}
            {f.length === 0 && (
              <div className="text-center py-20 text-muted-foreground col-span-full">
                <p>暂无生成记录</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            {selected && mediaUrl(selected) ? (
              <div className="rounded-xl border bg-card overflow-hidden">
                <div className="flex items-center justify-between p-4 border-b border-white/5">
                  <div>
                    <p className="font-medium">{typeLabel(selected.type)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(selected.createdAt).toLocaleString("zh-CN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={mediaUrl(selected)}
                      download
                      className="text-sm text-primary hover:underline"
                    >
                      {isImageType(selected.type) ? "下载图片" : "下载视频"}
                    </a>
                    <Button variant="ghost" size="icon" onClick={() => setSelected(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {isImageType(selected.type) ? (
                  <div className="bg-black flex items-center justify-center min-h-[300px] p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mediaUrl(selected)}
                      alt=""
                      className="max-h-[60vh] w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="aspect-video bg-black flex items-center justify-center">
                    <video
                      src={selected.outputVideoUrl}
                      controls
                      autoPlay
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLVideoElement).style.display = "none";
                      }}
                    />
                  </div>
                )}
                <div className="p-3 flex items-center gap-3">
                  <a href={mediaUrl(selected)} download className="text-sm text-primary hover:underline">
                    {isImageType(selected.type) ? "下载图片" : "下载视频"}
                  </a>
                  <span className="text-xs text-muted-foreground">{selected.status}</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full min-h-[300px] text-muted-foreground text-sm border rounded-xl bg-card/50">
                点击左侧已完成的记录预览
              </div>
            )}
          </div>
        </div>

        <Dialog
          open={!!deleteTarget}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>确认删除</DialogTitle>
              <DialogDescription>
                此操作将永久删除该生成记录和相关文件，无法撤销。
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

        <Dialog
          open={showBatchDeleteDialog}
          onOpenChange={(open) => {
            if (!open) setShowBatchDeleteDialog(false);
          }}
        >
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>批量删除</DialogTitle>
              <DialogDescription>
                确认删除选中的 {selectedIds.size} 条记录及其文件？此操作无法撤销。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline">取消</Button>} />
              <Button variant="destructive" onClick={handleBatchDelete} disabled={batchDeleting}>
                {batchDeleting ? `删除中...` : `确认删除 ${selectedIds.size} 条`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
