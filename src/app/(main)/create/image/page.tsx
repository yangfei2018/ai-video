"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload,
  Image as ImageIcon,
  Type,
  Loader2,
  Wand2,
  History,
  X,
  Download,
  Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ImageActionBar } from "@/components/create/image-params-popover";
import { CreateModeTabs } from "@/components/create/create-mode-tabs";

const IMAGE_MODELS = [
  { id: "seedream-4.0", name: "Seedream 4.0", credits: 2, desc: "电商主图推荐" },
  { id: "seedream-4.5", name: "Seedream 4.5", credits: 3, desc: "更高画质" },
  { id: "gpt-image-2", name: "GPT Image 2", credits: 8, desc: "高端档 · 需配置聚合 API" },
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

export default function CreateImagePage() {
  const [mode, setMode] = useState<"text2image" | "image2image">("text2image");
  const [prompt, setPrompt] = useState("");
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [refUrl, setRefUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [model, setModel] = useState("seedream-4.0");
  const [sizeTier, setSizeTier] = useState("2K");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [n, setN] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [preview, setPreview] = useState<HistoryItem | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const m = IMAGE_MODELS.find((x) => x.id === model);
  const credits = (m?.credits || 2) * n;

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/tasks?type=image&pageSize=24");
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
    const preview = URL.createObjectURL(file);
    setRefPreview(preview);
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
          setHistory((prev) => {
            const exists = prev.some((h) => h.id === taskId);
            if (!exists) return prev;
            return prev.map((h) =>
              h.id === taskId ? { ...h, status: data.status, progress: data.progress } : h
            );
          });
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

  return (
    <div className="container max-w-6xl py-8 px-4">
      <CreateModeTabs active="image" />

      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">图片创作</h1>
        <p className="text-sm text-muted-foreground mt-1">
          文生图 / 图生图 · Seedream 主模型 · 可选 GPT Image 2
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        {/* 左栏 */}
        <div className="space-y-4">
          <div className="inline-flex rounded-xl border border-white/10 bg-black/25 p-1">
            <button
              type="button"
              onClick={() => setMode("text2image")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium",
                mode === "text2image"
                  ? "bg-white/10 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Type className="h-4 w-4" />
              文生图
            </button>
            <button
              type="button"
              onClick={() => setMode("image2image")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium",
                mode === "image2image"
                  ? "bg-white/10 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ImageIcon className="h-4 w-4" />
              图生图
            </button>
          </div>

          {mode === "image2image" && (
            <div className="rounded-2xl border border-dashed border-white/15 bg-black/20 p-4">
              {refPreview ? (
                <div className="relative inline-block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={refPreview}
                    alt="参考图"
                    className="max-h-48 rounded-xl object-contain"
                  />
                  <button
                    type="button"
                    className="absolute -top-2 -right-2 rounded-full bg-black/70 p-1"
                    onClick={() => {
                      if (refPreview) URL.revokeObjectURL(refPreview);
                      setRefPreview(null);
                      setRefUrl(null);
                    }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                  {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/50">
                      <Loader2 className="h-6 w-6 animate-spin" />
                    </div>
                  )}
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center gap-2 py-8 text-muted-foreground hover:text-foreground">
                  <Upload className="h-8 w-8" />
                  <span className="text-sm">上传参考图</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadRef(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium">提示词</label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={enhancing || !prompt.trim()}
                onClick={handleEnhance}
                className="gap-1.5"
              >
                {enhancing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                AI 润色
              </Button>
            </div>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="描述你想要的商品图：品类、材质、光影、背景、构图…"
              className="min-h-[140px] resize-y bg-black/30"
            />
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setPrompt(s.prompt)}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-white/10"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <ImageActionBar
            model={model}
            models={IMAGE_MODELS}
            sizeTier={sizeTier}
            aspectRatio={aspectRatio}
            n={n}
            credits={credits}
            disabled={generating || uploading}
            loadingLabel={generating ? "生成中…" : null}
            onModelChange={setModel}
            onSizeTierChange={setSizeTier}
            onAspectRatioChange={setAspectRatio}
            onNChange={setN}
            onGenerate={handleGenerate}
          />
        </div>

        {/* 右栏历史 */}
        <aside className="rounded-2xl border border-white/10 bg-black/20 p-4 h-fit lg:sticky lg:top-24">
          <div className="flex items-center gap-2 mb-4">
            <History className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">生成历史</h2>
          </div>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground py-10 text-center">暂无图片记录</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-[70vh] overflow-y-auto pr-1">
              {history.map((h) => {
                const url = h.outputImageUrl || h.thumbnailUrl;
                const pending = h.status === "pending" || h.status === "processing";
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => url && setPreview(h)}
                    className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-black/40 group"
                  >
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        {pending ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <ImageIcon className="h-5 w-5 opacity-40" />
                        )}
                      </div>
                    )}
                    {pending && (
                      <div className="absolute inset-x-0 bottom-0 bg-black/60 px-1 py-0.5 text-[10px] text-center">
                        {h.progress || 0}%
                      </div>
                    )}
                    {h.status === "failed" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-[10px] text-red-300 px-1">
                        失败
                      </div>
                    )}
                    {url && (
                      <span className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity rounded bg-black/60 p-1">
                        <Maximize2 className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {/* 预览弹层 */}
      {preview?.outputImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl border border-white/10 bg-[#14151a] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview.outputImageUrl}
              alt=""
              className="max-h-[70vh] w-full object-contain rounded-xl"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => downloadImage(preview.outputImageUrl!, preview.id)}
              >
                <Download className="h-3.5 w-3.5" />
                下载
              </Button>
              <Button size="sm" onClick={() => setPreview(null)}>
                关闭
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
