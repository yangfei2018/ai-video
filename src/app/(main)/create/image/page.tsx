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
  Copy,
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

/** 仅展示 Seedream 5.0 系列 + GPT Image */
const IMAGE_MODELS = [
  {
    id: "seedream-5.0-pro",
    name: "Seedream 5.0 Pro",
    credits: 4,
    desc: "最新旗舰 · 画质与文字表现更强",
    icon: "image" as const,
  },
  {
    id: "seedream-5.0",
    name: "Seedream 5.0",
    credits: 0,
    desc: "免费额度 · 日常电商出图",
    icon: "image" as const,
  },
  {
    id: "gpt-image-2",
    name: "GPT Image 2",
    credits: 8,
    desc: "OpenAI 旗舰图片生成与编辑模型",
    icon: "gpt" as const,
  },
];

interface HistoryItem {
  id: string;
  status: string;
  type: string;
  model?: string | null;
  outputImageUrl?: string | null;
  thumbnailUrl?: string | null;
  errorMessage?: string | null;
  progress?: number;
  createdAt: string;
  inputConfig?: {
    prompt?: string;
    imageUrls?: string[];
    aspectRatio?: string;
    size?: string;
    model?: string;
  };
}

function mediaUrl(h: HistoryItem) {
  return h.outputImageUrl || h.thumbnailUrl || null;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${mm}-${dd} ${hh}:${mi}`;
}

function modelLabel(id?: string | null) {
  if (!id) return "图片模型";
  return IMAGE_MODELS.find((m) => m.id === id)?.name || id;
}

function typeLabel(type?: string) {
  if (type === "image2image") return "图生图";
  return "文生图";
}

function aspectCss(ratio?: string) {
  if (ratio === "16:9") return "16 / 9";
  if (ratio === "1:1") return "1 / 1";
  if (ratio === "3:4") return "3 / 4";
  return "9 / 16";
}

export default function CreateImagePage() {
  const [mode, setMode] = useState<"text2image" | "image2image">("text2image");
  const [prompt, setPrompt] = useState("");
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [model, setModel] = useState("seedream-5.0-pro");
  const [sizeTier, setSizeTier] = useState("1K");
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
              inputConfig: { prompt: prompt.trim(), aspectRatio, size: sizeTier, model },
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
          model,
          createdAt: new Date().toISOString(),
          progress: 0,
          inputConfig: { prompt: prompt.trim(), aspectRatio, size: sizeTier, model },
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

  const copyPrompt = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      toast.success("已复制提示词");
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <>
      <CreateShell
        active="image"
        title="图片创作"
        left={
          <>
            <ModelPicker
              value={model}
              models={IMAGE_MODELS}
              onChange={setModel}
              disabled={generating}
            />

            <CreateTypeTabs
              value={mode}
              onChange={(id) => setMode(id)}
              options={[
                { id: "text2image", label: "文生图" },
                { id: "image2image", label: "图生图" },
              ]}
            />

            {mode === "image2image" && (
              <div>
                <p className="mb-3 text-sm font-medium text-[#edeef0]">上传图片</p>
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
                      className="h-[120px] w-[120px] rounded-xl object-cover ring-1 ring-white/10"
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
                    className="flex h-[120px] w-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-transparent text-[#b0b4ba] transition hover:border-white/30 hover:text-[#edeef0]"
                  >
                    <Plus className="h-6 w-6" />
                  </button>
                )}
              </div>
            )}

            <div>
              <p className="mb-3 text-sm font-medium text-[#edeef0]">提示词</p>
              <div className="rounded-xl border border-[#272a2d] bg-[#0c0c0e]/40">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="描述你想要的商品图：品类、材质、光影、背景、构图…"
                  className="min-h-[160px] w-full resize-none bg-transparent px-4 py-3.5 text-sm leading-relaxed text-[#edeef0] placeholder:text-white/30 outline-none"
                />
                <div className="flex items-center px-3 pb-3">
                  <button
                    type="button"
                    disabled={enhancing || generating || !prompt.trim()}
                    onClick={handleEnhance}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition",
                      "border border-[var(--brand-g1)]/35 bg-[var(--brand-g1)]/10 text-[var(--brand-active)]",
                      "hover:bg-[var(--brand-g1)]/18 disabled:pointer-events-none disabled:opacity-40"
                    )}
                  >
                    {enhancing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="h-3.5 w-3.5" />
                    )}
                    {enhancing ? "润色中…" : "AI 润色"}
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-[#b0b4ba]">
                可先「AI 润色」优化提示词，再点底部「生成」出图；输入文字本身不会触发生成。
              </p>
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
              <span className="text-sm text-[#b0b4ba]">
                生成历史
                {history.length > 0 && (
                  <span className="ml-1.5 text-white/30">· {history.length}</span>
                )}
              </span>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="inline-flex items-center gap-1 text-xs text-[#b0b4ba] hover:text-[#edeef0]"
                >
                  {allSelected ? (
                    <CheckSquare className="h-3.5 w-3.5 text-[var(--brand-active)]" />
                  ) : (
                    <Square className="h-3.5 w-3.5" />
                  )}
                  全选
                </button>
              )}
            </div>
            {someSelected && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--brand-active)]">已选 {selectedIds.size}</span>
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
          <div className="flex flex-col gap-8 pb-8">
            {history.length === 0 ? (
              <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
                <ImageIcon className="mb-3 h-10 w-10 text-white/15" />
                <p className="text-sm text-white/35">在左侧填写提示词并生成，结果将显示在这里</p>
              </div>
            ) : (
              history.map((h) => {
                const url = mediaUrl(h);
                const pending = h.status === "pending" || h.status === "processing";
                const checked = selectedIds.has(h.id);
                const cfg = h.inputConfig || {};
                const promptText = cfg.prompt || "";
                const ratio = cfg.aspectRatio || "9:16";
                const size = cfg.size || "1K";
                const mid = cfg.model || h.model;

                return (
                  <article key={h.id} className="flex w-full flex-col gap-1">
                    <header className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleSelect(h.id)}
                          className="shrink-0 text-[#b0b4ba] hover:text-[#edeef0]"
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 text-[var(--brand-active)]" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <ImageIcon className="h-4 w-4 shrink-0 text-[#edeef0]" />
                        <span className="shrink-0 text-sm font-semibold text-[#edeef0]">
                          图片创作
                        </span>
                        <span className="inline-flex rounded-lg bg-[rgba(221,234,248,0.08)] px-2 py-1 text-xs text-[#b0b4ba]">
                          {modelLabel(mid)} · {typeLabel(h.type)}
                        </span>
                        <span className="inline-flex rounded-lg bg-[rgba(221,234,248,0.08)] px-2 py-1 text-xs text-[#b0b4ba]">
                          {size} · {ratio}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-[#b0b4ba]">
                        {formatDate(h.createdAt)}
                      </span>
                    </header>

                    {promptText && (
                      <div className="flex items-start gap-2 px-2 py-2">
                        <p className="min-w-0 flex-1 truncate text-sm leading-6 text-[#b0b4ba]" title={promptText}>
                          {promptText}
                        </p>
                        <button
                          type="button"
                          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs text-[#b0b4ba] hover:bg-white/5 hover:text-[#edeef0]"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            void copyPrompt(promptText);
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          复制
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4">
                      <div
                        className="group relative w-[240px] max-w-full overflow-hidden rounded-xl bg-[#141516]"
                        style={{ aspectRatio: aspectCss(ratio) }}
                      >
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
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-white/25">
                              {pending ? (
                                <Loader2 className="h-7 w-7 animate-spin text-[var(--brand-active)]/80" />
                              ) : (
                                <ImageIcon className="h-7 w-7" />
                              )}
                            </div>
                          )}
                        </button>

                        {pending && (
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-2 text-center text-[10px] text-white/70">
                            {h.progress || 0}%
                          </div>
                        )}
                        {h.status === "failed" && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 text-xs text-red-300">
                            失败
                          </div>
                        )}

                        <div className="absolute right-3 top-3 z-10 flex gap-0.5 rounded bg-black/60 p-0.5 opacity-0 transition group-hover:opacity-100">
                          {url && (
                            <button
                              type="button"
                              className="rounded-lg p-1 text-[#edeef0] hover:bg-white/10"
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
                            className="rounded-lg p-1 text-[#edeef0] hover:bg-white/10 hover:text-red-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteOne(h);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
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
