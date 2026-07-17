"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Upload, Play, Loader2, XCircle,
  Wand2, Dices, Sparkles, X, Check,
  Download, Trash2, CheckSquare, Square, Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CreateActionBar } from "@/components/create/video-params-popover";
import { ModelPicker } from "@/components/create/model-picker";
import { CreateShell, CreateTypeTabs } from "@/components/create/create-shell";
import { GenerationMask } from "@/components/create/generation-mask";

/** 仅展示 Seedance 2.0 系列 */
const models = [
  { id: "seedance-2.0", name: "Seedance 2.0", credits: 15, desc: "最新旗舰 · 多模态音视频 · 推荐", icon: "video" as const },
  { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", credits: 12, desc: "加速版 · 快至30秒", icon: "video" as const },
  { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", credits: 8, desc: "轻量版 · 极致性价比", icon: "video" as const },
];

const suggestions = [
  { label: "夏季连衣裙", prompt: "夏季碎花连衣裙，轻薄透气雪纺面料，收腰显瘦，适合海边度假", icon: "👗" },
  { label: "精华液", prompt: "玻尿酸补水精华液，质地清爽易吸收，敏感肌可用，7天见效", icon: "✨" },
  { label: "蓝牙耳机", prompt: "主动降噪蓝牙耳机，40小时长续航，金属机身质感，运动防汗", icon: "🎧" },
  { label: "手工曲奇", prompt: "黄油手工曲奇礼盒，酥脆浓香，进口原料，节日送礼首选", icon: "🍪" },
  { label: "轻奢项链", prompt: "S925纯银锁骨链，锆石镶嵌，精致小众设计，日常通勤百搭", icon: "💎" },
];

/** 进度条与步骤按约 5 分钟峰值估算（与线上 LLM 实测接近） */
const ENHANCE_ETA_MS = 300_000;
const ENHANCE_STEPS = [
  { label: "理解你的需求", atMs: 0 },
  { label: "解析商品信息、提炼卖点", atMs: 40_000 },
  { label: "设计分镜与运镜", atMs: 100_000 },
  { label: "生成中文可读稿与英文投稿稿", atMs: 180_000 },
];

interface UploadedImage {
  preview: string;
  url: string | null;
  uploading: boolean;
}

interface TemplateInfo {
  id: string;
  title: string;
  scriptSkeleton?: string;
}

interface HistoryItem {
  id: string;
  status: string;
  type: string;
  outputVideoUrl?: string | null;
  thumbnailUrl?: string | null;
  progress?: number;
  createdAt: string;
  errorMessage?: string | null;
}

function videoUrl(h: HistoryItem) {
  return h.outputVideoUrl || null;
}

export default function CreatePage() {
  const [mode, setMode] = useState<"text2video" | "image2video">("text2video");
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [selectedModel, setSelectedModel] = useState("seedance-2.0");
  const [duration, setDuration] = useState("10");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [resolution, setResolution] = useState("1080P");
  const [generating, setGenerating] = useState(false);
  const [taskStatus, setTaskStatus] = useState<any>(null);
  const [charCount, setCharCount] = useState(0);

  const [enhancing, setEnhancing] = useState(false);
  const [enhanceStep, setEnhanceStep] = useState(0);
  const [enhanceElapsed, setEnhanceElapsed] = useState(0);
  const [englishScript, setEnglishScript] = useState<string | null>(null);
  const [chineseScript, setChineseScript] = useState<string | null>(null);
  const [zhDirty, setZhDirty] = useState(false);
  const [enhanceSource, setEnhanceSource] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [enhanceAbort, setEnhanceAbort] = useState<AbortController | null>(null);
  const [template, setTemplate] = useState<TemplateInfo | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [preview, setPreview] = useState<HistoryItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [showBatchDelete, setShowBatchDelete] = useState(false);
  const [deleteOne, setDeleteOne] = useState<HistoryItem | null>(null);
  const [deletingOne, setDeletingOne] = useState(false);
  const [scriptFlash, setScriptFlash] = useState(false);
  const scriptPanelRef = useRef<HTMLDivElement>(null);

  const hasScript = chineseScript !== null || englishScript !== null;
  const m = models.find((x) => x.id === selectedModel);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/tasks?type=video&pageSize=48");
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
    const templateId = new URLSearchParams(window.location.search).get("template");
    if (!templateId) return;
    fetch(`/api/templates/${templateId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }) => {
        const cfg = data.config || {};
        setTemplate({ id: data.id, title: data.title, scriptSkeleton: cfg.scriptSkeleton });
        if (cfg.duration) setDuration(String(cfg.duration));
        if (cfg.aspectRatio) setAspectRatio(cfg.aspectRatio);
        if (data.description) {
          setPrompt(data.description);
          setCharCount(data.description.length);
        }
        toast.success(`已应用模板「${data.title}」`);
      })
      .catch(() => toast.error("模板加载失败"));
  }, []);

  useEffect(() => {
    if (!enhancing) return;
    setEnhanceStep(0);
    setEnhanceElapsed(0);
    const started = Date.now();
    const tick = setInterval(() => {
      const elapsed = Date.now() - started;
      setEnhanceElapsed(elapsed);
      let step = 0;
      for (let i = 0; i < ENHANCE_STEPS.length; i++) {
        if (elapsed >= ENHANCE_STEPS[i].atMs) step = i;
      }
      setEnhanceStep(step);
    }, 1000);
    return () => clearInterval(tick);
  }, [enhancing]);

  const clearScripts = () => {
    setEnglishScript(null);
    setChineseScript(null);
    setZhDirty(false);
    setEnhanceSource(null);
  };

  const uploadImage = async (file: File) => {
    const preview = URL.createObjectURL(file);
    setImages((prev) => [...prev, { preview, url: null, uploading: true }]);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "上传失败");
      setImages((prev) =>
        prev.map((img) => (img.preview === preview ? { ...img, url: data.url, uploading: false } : img))
      );
    } catch (err: any) {
      setImages((prev) => prev.filter((img) => img.preview !== preview));
      toast.error(err?.message || "图片上传失败");
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    e.target.value = "";
    files.forEach((f) => uploadImage(f));
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index]?.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleEnhance = async () => {
    if (!prompt.trim()) {
      toast.error("请先输入商品描述");
      return;
    }
    const ac = new AbortController();
    setEnhanceAbort(ac);
    setEnhancing(true);
    clearScripts();
    try {
      const res = await fetch("/api/ai/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify({
          mode: "enhance",
          prompt,
          aspectRatio,
          duration: parseInt(duration),
          resolution,
          hasImage: mode === "image2video" && images.length > 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "增强失败");
        return;
      }
      setEnglishScript(data.enhanced);
      setChineseScript(data.enhancedZh || data.enhanced);
      setZhDirty(false);
      setEnhanceSource(data.source);
      setEnhanceStep(ENHANCE_STEPS.length - 1);
      setScriptFlash(true);
      // 布局会切到结果视图；滚到结果卡顶部，避免仍停在模型选择区
      requestAnimationFrame(() => {
        scriptPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      window.setTimeout(() => setScriptFlash(false), 2600);
      if (data.source === "llm") {
        toast.success("分镜已生成，左侧已切换为「AI 分镜结果」");
      } else {
        toast.warning(`已降级模板脚本：${data.fallbackReason || "未知原因"}`);
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") toast.error("网络错误");
    } finally {
      setEnhancing(false);
      setEnhanceAbort(null);
    }
  };

  const resolveEnglishForSubmit = async (): Promise<string | null> => {
    if (!englishScript?.trim() && !chineseScript?.trim()) return prompt || null;
    if (!zhDirty || !chineseScript?.trim()) return englishScript;
    setSyncing(true);
    try {
      const res = await fetch("/api/ai/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "sync",
          chineseScript,
          aspectRatio,
          duration: parseInt(duration),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.english) {
        toast.error(data.error || "中文稿同步英文失败");
        return null;
      }
      setEnglishScript(data.english);
      setZhDirty(false);
      return data.english as string;
    } catch {
      toast.error("同步英文失败");
      return null;
    } finally {
      setSyncing(false);
    }
  };

  const handleGenerate = async () => {
    if (mode === "text2video" && !prompt.trim() && !englishScript?.trim()) {
      toast.error("请输入视频描述");
      return;
    }
    if (mode === "image2video") {
      if (!images.length) {
        toast.error("请上传素材图片");
        return;
      }
      if (images.some((img) => img.uploading)) {
        toast.error("图片上传中，请稍候");
        return;
      }
      if (!images[0].url) {
        toast.error("图片上传失败，请重新上传");
        return;
      }
    }

    const finalEnglish = await resolveEnglishForSubmit();
    if (finalEnglish === null && (chineseScript || englishScript)) return;

    setGenerating(true);
    setTaskStatus({ status: "pending", progress: 0 });
    try {
      const useEnhanced = Boolean(finalEnglish?.trim() && (englishScript || chineseScript));
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          model: selectedModel,
          prompt: useEnhanced ? finalEnglish : prompt || null,
          skipEnhance: useEnhanced,
          imageUrl: mode === "image2video" ? images[0]?.url || null : null,
          duration: parseInt(duration),
          aspectRatio,
          resolution,
          templateId: template?.id || null,
          scriptSkeleton: template?.scriptSkeleton || undefined,
        }),
      });
      if (!res.ok) {
        toast.error((await res.json()).error || "生成失败");
        setGenerating(false);
        return;
      }
      const { taskId } = await res.json();
      setHistory((prev) => [
        {
          id: taskId,
          status: "pending",
          type: mode,
          createdAt: new Date().toISOString(),
          progress: 0,
        },
        ...prev,
      ]);
      pollTaskStatus(taskId);
    } catch {
      toast.error("网络错误");
      setGenerating(false);
    }
  };

  const pollTaskStatus = async (taskId: string) => {
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const res = await fetch("/api/ai/task/" + taskId);
        const data = await res.json();
        setTaskStatus(data);
        setHistory((prev) =>
          prev.map((h) =>
            h.id === taskId
              ? {
                  ...h,
                  status: data.status,
                  progress: data.progress,
                  outputVideoUrl: data.videoUrl || h.outputVideoUrl,
                }
              : h
          )
        );
        if (data.status === "completed") {
          setGenerating(false);
          toast.success("生成完成");
          await loadHistory();
          setPreview({
            id: taskId,
            status: "completed",
            type: mode,
            outputVideoUrl: data.videoUrl,
            createdAt: new Date().toISOString(),
          });
          return;
        }
        if (data.status === "failed") {
          setGenerating(false);
          toast.error(data.error || "生成失败");
          await loadHistory();
          return;
        }
      } catch {}
    }
    setGenerating(false);
    toast.error("生成超时");
  };

  const allSelected = history.length > 0 && history.every((h) => selectedIds.has(h.id));
  const someSelected = selectedIds.size > 0;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) setSelectedIds(new Set());
    else setSelectedIds(new Set(history.map((h) => h.id)));
  };

  const downloadVideo = (url: string, id: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `video-${id}.mp4`;
    a.target = "_blank";
    a.click();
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
    const items = history.filter((h) => selectedIds.has(h.id) && videoUrl(h));
    let nOk = 0;
    for (const h of items) {
      downloadVideo(videoUrl(h)!, h.id);
      nOk++;
      await new Promise((r) => setTimeout(r, 400));
    }
    toast.success(`已触发 ${nOk} 个下载`);
    setSelectedIds(new Set());
    setBatchDownloading(false);
  };

  const progressPct = enhancing
    ? Math.min(96, 4 + (enhanceElapsed / ENHANCE_ETA_MS) * 92)
    : 0;
  const elapsedLabel = (() => {
    const s = Math.floor(enhanceElapsed / 1000);
    const m = Math.floor(s / 60);
    return m > 0 ? `${m}分${s % 60}秒` : `${s}秒`;
  })();

  return (
    <>
      {/* 设计分镜蒙层：按 2–5 分钟峰值提示 */}
      {enhancing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-card shadow-2xl p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] bg-clip-text text-transparent">
                  正在设计分镜脚本
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  预计 2–5 分钟 · 已用时 {elapsedLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  enhanceAbort?.abort();
                  setEnhancing(false);
                  setEnhanceAbort(null);
                }}
                className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded-md hover:bg-white/5"
              >
                停止
              </button>
            </div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden mb-5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] transition-all duration-1000"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <ul className="space-y-3 mb-4">
              {ENHANCE_STEPS.map((item, i) => {
                const done = enhanceStep > i;
                const active = enhanceStep === i;
                return (
                  <li key={item.label} className="flex items-center gap-3 text-sm">
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full border text-[10px]",
                        done || active ? "border-primary text-primary bg-primary/10" : "border-white/15 text-white/25"
                      )}
                    >
                      {done ? <Check className="h-3 w-3" /> : active ? <Loader2 className="h-3 w-3 animate-spin" /> : i + 1}
                    </span>
                    <span className={done || active ? "text-foreground" : "text-muted-foreground"}>{item.label}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              完成后左侧会切换为「AI 分镜结果」，可滚动查看完整中英文稿（不会替换你的商品描述）。
            </p>
          </div>
        </div>
      )}

      <CreateShell
        active="video"
        title="视频创作"
        left={
          <>
            <ModelPicker
              value={selectedModel}
              models={models}
              onChange={setSelectedModel}
              disabled={generating || enhancing}
            />

            <CreateTypeTabs
              value={mode}
              onChange={(id) => setMode(id)}
              options={[
                { id: "text2video", label: "文生视频" },
                { id: "image2video", label: "图生视频" },
              ]}
            />

            {template && (
              <div className="flex items-center gap-2 rounded-xl border border-[#272a2d] bg-[#212225] px-3 py-2 text-sm">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--brand-active)]" />
                <span className="text-[#edeef0]/80">
                  模板：<span className="font-medium text-[#edeef0]">{template.title}</span>
                </span>
                <button type="button" onClick={() => setTemplate(null)} className="ml-auto text-[#b0b4ba] hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* 分镜已出：结果优先置顶；图片/描述收成摘要，左栏可正常滚动 */}
            {hasScript ? (
              <>
                <div
                  ref={scriptPanelRef}
                  className={cn(
                    "shrink-0 overflow-hidden rounded-xl border bg-[#141516] transition",
                    scriptFlash
                      ? "border-[var(--brand-g1)] shadow-[0_0_0_1px_var(--brand-g1)]"
                      : "border-[var(--brand-g1)]/40"
                  )}
                >
                  <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[var(--brand-g1)]/10 px-3 py-2.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--brand-active)]" />
                    <span className="text-sm font-medium text-[#edeef0]">AI 分镜结果</span>
                    <Badge className="border-0 bg-black/30 px-1.5 py-0 text-[10px] text-[#b0b4ba]">
                      {enhanceSource === "llm" ? "AI 导演" : "模板引擎"}
                    </Badge>
                    {zhDirty && (
                      <Badge className="border-0 bg-amber-500/20 px-1.5 py-0 text-[10px] text-amber-300">
                        已修改
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-3 p-3">
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium text-[#b0b4ba]">中文稿（可编辑）</p>
                      <Textarea
                        value={chineseScript || ""}
                        onChange={(e) => {
                          setChineseScript(e.target.value);
                          setZhDirty(true);
                        }}
                        rows={12}
                        className="min-h-[220px] resize-y border border-white/5 bg-black/20 px-3 py-2.5 text-sm leading-relaxed text-[#edeef0]/90 focus-visible:ring-1 focus-visible:ring-[var(--brand-g1)]/40"
                      />
                    </div>
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium text-[#b0b4ba]">
                        英文投稿稿
                        <span className="ml-1 font-normal text-white/35">（点底部生成时提交这份）</span>
                      </p>
                      <pre className="max-h-[240px] overflow-auto rounded-lg border border-white/5 bg-black/30 p-3 text-[11px] whitespace-pre-wrap text-white/55">
                        {englishScript}
                      </pre>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 rounded-xl border border-[#272a2d] bg-[#0c0c0e]/40 px-4 py-3">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[#b0b4ba]">商品描述</p>
                    <button
                      type="button"
                      onClick={clearScripts}
                      className="shrink-0 text-[11px] text-[var(--brand-active)] hover:underline"
                    >
                      返回修改描述并重新设计
                    </button>
                  </div>
                  <p className="line-clamp-2 text-sm leading-relaxed text-[#edeef0]/80">{prompt}</p>
                </div>

                {mode === "image2video" && images.length > 0 && (
                  <div className="shrink-0">
                    <p className="mb-2 text-xs font-medium text-[#b0b4ba]">参考图 · {images.length} 张</p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {images.map((img) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={img.preview}
                          src={img.preview}
                          alt=""
                          className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-white/10"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                {mode === "image2video" && (
                  <div>
                    <p className="mb-3 text-sm font-medium text-[#edeef0]">上传图片</p>
                    {images.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {images.map((img, i) => (
                          <div key={img.preview} className="relative">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.preview}
                              alt=""
                              className={cn(
                                "h-[120px] w-[120px] rounded-xl object-cover ring-1 ring-white/10",
                                img.uploading && "opacity-50"
                              )}
                            />
                            {img.uploading && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-active)]" />
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(i)}
                              className="absolute -right-1.5 -top-1.5 rounded-full bg-[#1a1a1e] p-0.5 ring-1 ring-white/15"
                            >
                              <XCircle className="h-3.5 w-3.5 text-white/70" />
                            </button>
                          </div>
                        ))}
                        <label className="flex h-[120px] w-[120px] cursor-pointer items-center justify-center rounded-xl border border-dashed border-white/15 text-[#b0b4ba] hover:border-white/30 hover:text-[#edeef0]">
                          <Upload className="h-6 w-6" />
                          <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                        </label>
                      </div>
                    ) : (
                      <label className="flex h-[120px] w-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 text-[#b0b4ba] transition hover:border-white/30 hover:text-[#edeef0]">
                        <Upload className="h-6 w-6" />
                        <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                      </label>
                    )}
                  </div>
                )}

                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-[#edeef0]">商品描述</p>
                    <button
                      type="button"
                      onClick={() => {
                        const s = suggestions[Math.floor(Math.random() * suggestions.length)];
                        setPrompt(s.prompt);
                        setCharCount(s.prompt.length);
                        clearScripts();
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#b0b4ba] hover:text-[#edeef0]"
                    >
                      <Dices className="h-3.5 w-3.5" />
                      随机灵感
                    </button>
                  </div>
                  <div className="rounded-xl border border-[#272a2d] bg-[#0c0c0e]/40">
                    <Textarea
                      placeholder="描述商品和卖点，例如：夏季碎花连衣裙，轻薄透气，收腰显瘦…"
                      value={prompt}
                      onChange={(e) => {
                        setPrompt(e.target.value);
                        setCharCount(e.target.value.length);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                        }
                      }}
                      maxLength={2000}
                      className="min-h-[120px] resize-none border-0 bg-transparent px-4 py-3.5 text-sm leading-relaxed text-[#edeef0] placeholder:text-white/30 focus-visible:ring-0"
                    />
                    <div className="flex items-center justify-between gap-2 px-3 pb-3">
                      <button
                        type="button"
                        onClick={handleEnhance}
                        disabled={enhancing || generating || syncing || !prompt.trim()}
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
                        {enhancing ? "AI 导演设计中…" : "AI 设计分镜"}
                      </button>
                      <span className="text-[11px] tabular-nums text-white/25">{charCount}/2000</span>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#b0b4ba]">
                    设计完成后，左侧顶部会展示完整「AI 分镜结果」，可上下滚动查看。
                  </p>
                </div>
              </>
            )}
          </>
        }
        footer={
          <div className="space-y-2">
            {hasScript && !enhancing && (
              <p className="text-center text-[11px] text-[#b0b4ba]">
                {zhDirty ? "将先同步中文改动为英文，再提交" : "将使用 AI 分镜英文稿生成"}
              </p>
            )}
            <CreateActionBar
              duration={duration}
              resolution={resolution}
              aspectRatio={aspectRatio}
              credits={m?.credits}
              disabled={generating || enhancing || syncing}
              loadingLabel={
                syncing
                  ? "同步英文稿…"
                  : generating
                    ? `生成中 ${taskStatus?.progress || 0}%`
                    : enhancing
                      ? "等待分镜…"
                      : null
              }
              onDurationChange={setDuration}
              onResolutionChange={setResolution}
              onAspectRatioChange={setAspectRatio}
              onGenerate={handleGenerate}
            />
          </div>
        }
        rightHeader={
          <>
            <div className="flex items-center gap-3">
              <span className="text-sm text-[#b0b4ba]">
                生成历史
                {history.length > 0 && <span className="ml-1.5 text-white/30">· {history.length}</span>}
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
                <Video className="mb-3 h-10 w-10 text-white/15" />
                <p className="text-sm text-white/35">在左侧填写提示词并生成，结果将显示在这里</p>
              </div>
            ) : (
              history.map((h) => {
                const url = videoUrl(h);
                const pending = h.status === "pending" || h.status === "processing";
                const checked = selectedIds.has(h.id);
                const created = new Date(h.createdAt);
                const dateLabel = Number.isNaN(created.getTime())
                  ? ""
                  : `${String(created.getMonth() + 1).padStart(2, "0")}-${String(created.getDate()).padStart(2, "0")} ${String(created.getHours()).padStart(2, "0")}:${String(created.getMinutes()).padStart(2, "0")}`;
                return (
                  <article key={h.id} className="flex w-full flex-col gap-2">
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
                        <Video className="h-4 w-4 shrink-0 text-[#edeef0]" />
                        <span className="shrink-0 text-sm font-semibold text-[#edeef0]">视频创作</span>
                        <span className="inline-flex rounded-lg bg-[rgba(221,234,248,0.08)] px-2 py-1 text-xs text-[#b0b4ba]">
                          {h.type === "image2video" ? "图生视频" : "文生视频"}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-[#b0b4ba]">{dateLabel}</span>
                    </header>

                    <div className="flex flex-wrap gap-4">
                      <div className="group relative aspect-[9/16] w-[240px] max-w-full overflow-hidden rounded-xl bg-[#141516]">
                        <button
                          type="button"
                          className="absolute inset-0"
                          onClick={() => (url || pending) && setPreview(h)}
                        >
                          {url ? (
                            <video
                              src={url}
                              muted
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-white/25">
                              <Video className="h-7 w-7" />
                            </div>
                          )}
                          {url && (
                            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition group-hover:opacity-100">
                              <Play className="h-8 w-8 fill-white/80 text-white/80" />
                            </span>
                          )}
                        </button>

                        {pending && (
                          <GenerationMask
                            kind="video"
                            progress={(taskStatus?.taskId === h.id ? taskStatus?.progress : h.progress) || 0}
                          />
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
                                downloadVideo(url, h.id);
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

      {preview && videoUrl(preview) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
          onClick={() => setPreview(null)}
        >
          <div
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-[#141416] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={videoUrl(preview)!}
              controls
              autoPlay
              className="max-h-[72vh] w-full object-contain bg-black"
            />
            <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] px-4 py-3">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-white/70 ring-1 ring-white/10 hover:bg-white/5"
                onClick={() => downloadVideo(videoUrl(preview)!, preview.id)}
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
            <DialogDescription>将永久删除该视频记录，无法撤销。</DialogDescription>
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
