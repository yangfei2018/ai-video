"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Image as ImageIcon,
  Loader2,
  Wand2,
  X,
  Download,
  Plus,
  Trash2,
  CheckSquare,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ImageToolbar } from "@/components/create/image-params-popover";
import { ModelPicker } from "@/components/create/model-picker";
import { CreateShell, CreateTypeTabs } from "@/components/create/create-shell";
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

const IMAGE_MODELS = [
  { id: "seedream-5.0-pro", name: "Seedream 5.0 Pro", credits: 4, desc: "最新旗舰 · 画质最佳", badge: "5" },
  { id: "seedream-5.0", name: "Seedream 5.0", credits: 0, desc: "免费额度 · 每日限量", badge: "5" },
  { id: "seedream-4.5", name: "Seedream 4.5", credits: 3, desc: "更高画质", badge: "4" },
  { id: "seedream-4.0", name: "Seedream 4.0", credits: 2, desc: "电商主图推荐", badge: "4" },
  { id: "gpt-image-2", name: "GPT Image 2", credits: 8, desc: "需聚合 API", badge: "G" },
];

const SUGGESTIONS = [
  { label: "夏季连衣裙", prompt: "夏季碎花连衣裙，雪纺面料，收腰显瘦，白色背景棚拍，柔光，电商主图" },
  { label: "精华液", prompt: "玻尿酸补水精华液玻璃瓶，水珠质感，浅色渐变背景，高端护肤品广告图" },
  { label: "蓝牙耳机", prompt: "金属质感降噪蓝牙耳机，产品特写，深灰背景，电影级光影，电商详情图" },
  { label: "曲奇礼盒", prompt: "黄油手工曲奇礼盒俯拍，暖色调，木质桌面，节日氛围，美食摄影" },
];

interface HistoryItem {
  id: string;
  status: string;
  type: string;
  outputImageUrl?: string | null;
  thumbnailUrl?: string | null;
  errorMessage?: string | null;
  progress?: number;
  createdAt: string;
  inputConfig?: { prompt?: string; imageUrls?: string[] };
}

function mediaUrl(h: HistoryItem) {
  return h.outputImageUrl || h.thumbnailUrl || null;
}

export default function CreateImagePage() {
  const [mode, setMode] = useState<"text2image" | "image2image">("text2image");
  const [prompt, setPrompt] = useState("");
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [model, setModel] = useState("seedream-5.0-pro");
  const [sizeTier, setSizeTier] = useState("2K");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [n, setN] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [preview, setPreview] = useState<HistoryItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [showBatchDelete, setShowBatchDelete] = useState(false);
  const [deleteOne, setDeleteOne] = useState<HistoryItem | null>(null);
  const [deletingOne, setDeletingOne] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const m = IMAGE_MODELS.find((x) => x.id === model);
  const credits = (m?.credits || 2) * n;

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/tasks?type=image&pageSize=48");
      const data = await res.json();
      if (res.ok) setHistory(data.data || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (refPreview) URL.revokeObjectURL(refPreview);
    };
  }, [refPreview]);

  const uploadRef = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setRefPreview(previewUrl);
    setRefUrl(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "上传失败");
      setRefUrl(data.url);
      toast.success("参考图已上传");
    } catch (e: unknown) {
      setRefPreview(null);
      toast.error(e instanceof Error ? e.message : "上传失败");
    } finally {
      setUploading(false);
    }
  };

  const handleEnhance = async () => {
    if (!prompt.trim()) {
      toast.error("请先填写提示词");
      return;
    }
    setEnhancing(true);
    try {
      const res = await fetch("/api/ai/enhance-image-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          aspectRatio,
          hasImage: mode === "image2image" && Boolean(refUrl),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "润色失败");
      setPrompt(data.prompt);
      toast.success(data.source === "llm" ? "AI 润色完成" : "已用规则引擎润色");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "润色失败");
    } finally {
      setEnhancing(false);
    }
  };

  const pollTask = (taskId: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/ai/task/${taskId}`);
        const data = await res.json();
        if (!res.ok) return;
        if (data.status === "completed" || data.status === "failed") {
          if (pollRef.current) clearInterval(pollRef.current);
          pollRef.current = null;
          setGenerating(false);
          await loadHistory();
          if (data.status === "completed") {
            toast.success("图片生成完成");
            setPreview({
              id: taskId,
              status: "completed",
              type: mode,
              outputImageUrl: data.imageUrl,
              thumbnailUrl: data.imageUrl,
              createdAt: new Date().toISOString(),
            });
          } else {
            toast.error(data.error || "生成失败");
          }
        } else {
          setHistory((prev) =>
            prev.map((h) =>
              h.id === taskId ? { ...h, status: data.status, progress: data.progress } : h
            )
          );
        }
      } catch {
        /* ignore */
      }
    }, 2000);
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("请填写提示词");
      return;
    }
    if (mode === "image2image") {
      if (uploading) {
        toast.error("参考图上传中，请稍候");
        return;
      }
      if (!refUrl) {
        toast.error("请上传参考图");
        return;
      }
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          model,
          prompt: prompt.trim(),
          imageUrl: mode === "image2image" ? refUrl : undefined,
          aspectRatio,
          size: sizeTier,
          n,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "提交失败");

      toast.success("任务已提交");
      setHistory((prev) => [
        {
          id: data.taskId,
          status: "pending",
          type: mode,
          createdAt: new Date().toISOString(),
          progress: 0,
          inputConfig: { prompt: prompt.trim() },
        },
        ...prev,
      ]);
      pollTask(data.taskId);
    } catch (e: unknown) {
      setGenerating(false);
      toast.error(e instanceof Error ? e.message : "提交失败");
    }
  };

  const downloadImage = async (url: string, id: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `image-${id}.jpg`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      toast.error("下载失败");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allSelected = history.length > 0 && history.every((h) => selectedIds.has(h.id));
  const someSelected = selectedIds.size > 0;

  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(history.map((h) => h.id)));
  };

  const handleDeleteOne = async () => {
    if (!deleteOne) return;
    setDeletingOne(true);
    try {
      const res = await fetch(`/api/ai/task/${deleteOne.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "删除失败");
      }
      setHistory((prev) => prev.filter((h) => h.id !== deleteOne.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(deleteOne.id);
        return next;
      });
      if (preview?.id === deleteOne.id) setPreview(null);
      toast.success("已删除");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "删除失败");
    } finally {
      setDeletingOne(false);
      setDeleteOne(null);
    }
  };

  const handleBatchDelete = async () => {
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
      setHistory((prev) => prev.filter((h) => !selectedIds.has(h.id)));
      if (preview && selectedIds.has(preview.id)) setPreview(null);
      toast.success(`已删除 ${data.count || ids.length} 条`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "批量删除失败");
    } finally {
      setBatchDeleting(false);
      setSelectedIds(new Set());
      setShowBatchDelete(false);
    }
  };

  const handleBatchDownload = async () => {
    setBatchDownloading(true);
    const items = history.filter((h) => selectedIds.has(h.id) && mediaUrl(h));
    let nOk = 0;
    for (const h of items) {
      const url = mediaUrl(h)!;
      try {
        await downloadImage(url, h.id);
        nOk++;
        await new Promise((r) => setTimeout(r, 400));
      } catch {
        /* continue */
      }
    }
    toast.success(`已触发 ${nOk} 个下载`);
    setSelectedIds(new Set());
    setBatchDownloading(false);
  };

  return (
    <>
      <CreateShell
        active="image"
        title="图片创作"
        subtitle="文生图 / 图生图 · 电商主图与详情图"
        left={
          <>
            <CreateTypeTabs
              value={mode}
              onChange={setMode}
              options={[
                { id: "text2image", label: "文生图" },
                { id: "image2image", label: "图生图" },
              ]}
            />

            <ModelPicker
              value={model}
              models={IMAGE_MODELS}
              onChange={setModel}
              disabled={generating}
            />

            {mode === "image2image" && (
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadRef(f);
                    e.target.value = "";
                  }}
                />
                {refPreview ? (
                  <div className="relative inline-block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={refPreview}
                      alt="参考图"
                      className="h-24 w-24 rounded-xl object-cover ring-1 ring-white/10"
                    />
                    <button
                      type="button"
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-[#1a1a1e] p-1 ring-1 ring-white/15"
                      onClick={() => {
                        if (refPreview) URL.revokeObjectURL(refPreview);
                        setRefPreview(null);
                        setRefUrl(null);
                      }}
                    >
                      <X className="h-3 w-3 text-white/70" />
                    </button>
                    {uploading && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/55">
                        <Loader2 className="h-5 w-5 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/12 bg-white/[0.02] text-white/40 transition hover:border-white/25 hover:text-white/65"
                  >
                    <Plus className="h-5 w-5" />
                    <span className="text-[11px]">参考图</span>
                  </button>
                )}
              </div>
            )}

            <div className="relative flex min-h-[200px] flex-1 flex-col rounded-2xl border border-white/[0.07] bg-[#18181b]">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="描述你想要的商品图：品类、材质、光影、背景、构图…"
                className="min-h-[150px] flex-1 resize-none bg-transparent px-4 pb-12 pt-3.5 text-sm leading-relaxed text-white/90 placeholder:text-white/30 outline-none"
              />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span className="text-[11px] tabular-nums text-white/25">{prompt.length}</span>
                <button
                  type="button"
                  disabled={enhancing || !prompt.trim()}
                  onClick={handleEnhance}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-indigo-300 transition hover:bg-indigo-500/15 disabled:opacity-40"
                >
                  {enhancing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wand2 className="h-3 w-3" />}
                  AI 润色
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setPrompt(s.prompt)}
                  className="rounded-full px-2.5 py-1 text-[11px] text-white/40 ring-1 ring-white/[0.08] transition hover:bg-white/[0.05] hover:text-white/70"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </>
        }
        footer={
          <ImageToolbar
            sizeTier={sizeTier}
            aspectRatio={aspectRatio}
            n={n}
            credits={credits}
            disabled={uploading}
            loading={generating}
            onSizeTierChange={setSizeTier}
            onAspectRatioChange={setAspectRatio}
            onNChange={setN}
            onGenerate={handleGenerate}
          />
        }
        rightHeader={
          <>
            <div className="flex items-center gap-3">
              <span className="text-sm text-white/50">
                生成历史
                {history.length > 0 && <span className="ml-1.5 text-white/30">· {history.length}</span>}
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="inline-flex items-center gap-1 text-xs text-white/40 hover:text-white/70"
                >
                  {allSelected ? (
                    <CheckSquare className="h-3.5 w-3.5 text-indigo-400" />
                  ) : (
                    <Square className="h-3.5 w-3.5" />
                  )}
                  全选
                </button>
              )}
            </div>
            {someSelected && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-indigo-300">已选 {selectedIds.size}</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1 border-white/10"
                  disabled={batchDownloading}
                  onClick={handleBatchDownload}
                >
                  <Download className="h-3.5 w-3.5" />
                  {batchDownloading ? "下载中…" : "下载"}
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-8 gap-1"
                  onClick={() => setShowBatchDelete(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  删除
                </Button>
              </div>
            )}
          </>
        }
        right={
          <div className="p-5">
            {history.length === 0 ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <div className="mb-4 grid grid-cols-2 gap-1.5 opacity-60">
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className="h-2 w-2 rounded-full bg-indigo-400"
                      style={{ opacity: 0.35 + i * 0.15 }}
                    />
                  ))}
                </div>
                <p className="text-sm text-white/35">在左侧输入提示词，生成后显示在这里</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {history.map((h) => {
                  const url = mediaUrl(h);
                  const pending = h.status === "pending" || h.status === "processing";
                  const checked = selectedIds.has(h.id);
                  return (
                    <div
                      key={h.id}
                      className={cn(
                        "group relative aspect-square overflow-hidden rounded-xl bg-[#161618] ring-1 transition",
                        checked ? "ring-indigo-400/60" : "ring-white/[0.06] hover:ring-indigo-400/35"
                      )}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(h.id);
                        }}
                        className="absolute left-2 top-2 z-10 rounded bg-black/55 p-0.5 opacity-70 transition group-hover:opacity-100"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-indigo-400" />
                        ) : (
                          <Square className="h-4 w-4 text-white/70" />
                        )}
                      </button>

                      <button
                        type="button"
                        className="absolute inset-0"
                        onClick={() => url && setPreview(h)}
                      >
                        {url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={url}
                            alt=""
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-white/25">
                            {pending ? (
                              <Loader2 className="h-6 w-6 animate-spin text-indigo-400/80" />
                            ) : (
                              <ImageIcon className="h-6 w-6" />
                            )}
                          </div>
                        )}
                      </button>

                      {pending && (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5 text-center text-[10px] text-white/70">
                          {h.progress || 0}%
                        </div>
                      )}
                      {h.status === "failed" && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 text-xs text-red-300">
                          失败
                        </div>
                      )}

                      {/* 单条操作 */}
                      <div className="absolute bottom-2 right-2 z-10 flex gap-1 opacity-0 transition group-hover:opacity-100">
                        {url && (
                          <button
                            type="button"
                            className="rounded-md bg-black/70 p-1.5 text-white/80 ring-1 ring-white/10 hover:text-white"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadImage(url, h.id);
                            }}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="rounded-md bg-black/70 p-1.5 text-white/80 ring-1 ring-white/10 hover:text-red-300"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteOne(h);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        }
      />

      {preview && mediaUrl(preview) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
          onClick={() => setPreview(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#141416] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(preview)!} alt="" className="max-h-[72vh] w-full object-contain" />
            <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] px-4 py-3">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-white/70 ring-1 ring-white/10 hover:bg-white/5"
                onClick={() => downloadImage(mediaUrl(preview)!, preview.id)}
              >
                <Download className="h-3.5 w-3.5" />
                下载
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-red-300/90 ring-1 ring-white/10 hover:bg-red-500/10"
                onClick={() => {
                  setDeleteOne(preview);
                  setPreview(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                删除
              </button>
              <button
                type="button"
                className="rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/15"
                onClick={() => setPreview(null)}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      <Dialog open={!!deleteOne} onOpenChange={(o) => !o && setDeleteOne(null)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>将永久删除该图片记录，无法撤销。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">取消</Button>} />
            <Button variant="destructive" onClick={handleDeleteOne} disabled={deletingOne}>
              {deletingOne ? "删除中…" : "确认删除"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showBatchDelete} onOpenChange={setShowBatchDelete}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>批量删除</DialogTitle>
            <DialogDescription>
              确认删除选中的 {selectedIds.size} 条记录？此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline">取消</Button>} />
            <Button variant="destructive" onClick={handleBatchDelete} disabled={batchDeleting}>
              {batchDeleting ? "删除中…" : `确认删除 ${selectedIds.size} 条`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
