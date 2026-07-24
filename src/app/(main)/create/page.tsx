"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Upload, Play, Loader2, XCircle,
  Wand2, Dices, Sparkles, X, Check,
  Download, Trash2, CheckSquare, Square, Video, Copy, Clapperboard, LayoutTemplate,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
import { EcommerceWizard } from "@/components/create/ecommerce-wizard";
import { calcVideoCredits, VIDEO_DEFAULTS, normalizeVideoResolution } from "@/lib/ai/video-credits";
import {
  validatePromptForSubmit,
  hasBlockingIssues,
  type PromptIssue,
} from "@/lib/ai/prompt-validator";
import { getBoutiqueTemplate } from "@/lib/ecommerce-templates";
import { fillPromptTemplate } from "@/lib/ai/ecommerce-director";

type QualityPreset = "economy" | "test" | "final";

const QUALITY_PRESETS: Record<
  QualityPreset,
  { label: string; hint: string; model: string; resolution: string; duration: string; aspectRatio: string }
> = {
  economy: {
    label: "省积分",
    hint: "480P · 默认测款",
    model: "seedance-2.0",
    resolution: "480P",
    duration: "15",
    aspectRatio: "9:16",
  },
  test: {
    label: "快速测款",
    hint: "Fast · 720P",
    model: "seedance-2.0-fast",
    resolution: "720P",
    duration: "15",
    aspectRatio: "9:16",
  },
  final: {
    label: "高清终稿",
    hint: "2.0 · 1080P",
    model: "seedance-2.0",
    resolution: "1080P",
    duration: "15",
    aspectRatio: "9:16",
  },
};

/** 仅展示 Seedance 2.0 系列；积分随时长/分辨率动态计算 */
const models = [
  { id: "seedance-2.0", name: "Seedance 2.0", desc: "最新旗舰 · 多模态音视频 · 推荐", icon: "video" as const },
  { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", desc: "加速版 · 约旗舰7折", icon: "video" as const },
  { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", desc: "轻量版 · 约旗舰5折", icon: "video" as const },
];

const suggestions = [
  { label: "夏季连衣裙", prompt: "夏季碎花连衣裙，轻薄透气雪纺面料，收腰显瘦，适合海边度假", icon: "👗" },
  { label: "精华液", prompt: "玻尿酸补水精华液，质地清爽易吸收，敏感肌可用，7天见效", icon: "✨" },
  { label: "蓝牙耳机", prompt: "主动降噪蓝牙耳机，40小时长续航，金属机身质感，运动防汗", icon: "🎧" },
  { label: "手工曲奇", prompt: "黄油手工曲奇礼盒，酥脆浓香，进口原料，节日送礼首选", icon: "🍪" },
  { label: "轻奢项链", prompt: "S925纯银锁骨链，锆石镶嵌，精致小众设计，日常通勤百搭", icon: "💎" },
];

/** 轻量润色 / 导演重写进度（豆包实测 1–3 分钟） */
const ENHANCE_ETA_MS = 120_000;
const ENHANCE_STEPS = [
  { label: "读取原文结构", atMs: 0 },
  { label: "通顺语句", atMs: 8_000 },
  { label: "保留口播与约束", atMs: 18_000 },
  { label: "写回输入框", atMs: 32_000 },
];
const DIRECTOR_STEPS = [
  { label: "锁定商品主体", atMs: 0 },
  { label: "搭建黄金三段", atMs: 10_000 },
  { label: "写入强制约束", atMs: 22_000 },
  { label: "写回导演稿", atMs: 36_000 },
];
const PROMPT_MAX = 4000;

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
  model?: string | null;
  outputVideoUrl?: string | null;
  thumbnailUrl?: string | null;
  progress?: number;
  createdAt: string;
  errorMessage?: string | null;
  inputConfig?: {
    prompt?: string;
    aspectRatio?: string;
    duration?: number;
    resolution?: string;
    model?: string;
  } | null;
}

function videoUrl(h: HistoryItem) {
  return h.outputVideoUrl || null;
}

function modelLabel(id?: string | null) {
  if (!id) return "Seedance";
  const m = models.find((x) => x.id === id);
  return m?.name || id;
}

export default function CreatePage() {
  const [mode, setMode] = useState<"text2video" | "image2video">("text2video");
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [selectedModel, setSelectedModel] = useState("seedance-2.0");
  const [duration, setDuration] = useState(String(VIDEO_DEFAULTS.duration));
  const [aspectRatio, setAspectRatio] = useState(VIDEO_DEFAULTS.aspectRatio);
  const [resolution, setResolution] = useState(VIDEO_DEFAULTS.resolution);
  const [generating, setGenerating] = useState(false);
  const [taskStatus, setTaskStatus] = useState<any>(null);
  const [charCount, setCharCount] = useState(0);

  const [enhancing, setEnhancing] = useState(false);
  /** polish | director — 蒙层文案区分 */
  const [enhanceKind, setEnhanceKind] = useState<"polish" | "director">("polish");
  const [enhanceStep, setEnhanceStep] = useState(0);
  const [enhanceElapsed, setEnhanceElapsed] = useState(0);
  /** 已润色/导演重写/向导：中文稿写回输入框 */
  const [polished, setPolished] = useState(false);
  const [enhanceSource, setEnhanceSource] = useState<string | null>(null);
  const [enhanceAbort, setEnhanceAbort] = useState<AbortController | null>(null);
  const [template, setTemplate] = useState<TemplateInfo | null>(null);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>("economy");
  const [promptIssues, setPromptIssues] = useState<PromptIssue[]>([]);
  const [wizardOpen, setWizardOpen] = useState(false);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [preview, setPreview] = useState<HistoryItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [batchDeleting, setBatchDeleting] = useState(false);
  const [batchDownloading, setBatchDownloading] = useState(false);
  const [showBatchDelete, setShowBatchDelete] = useState(false);
  const [deleteOne, setDeleteOne] = useState<HistoryItem | null>(null);
  const [deletingOne, setDeletingOne] = useState(false);

  const currentCredits = calcVideoCredits({
    model: selectedModel,
    resolution,
    duration,
  });
  const modelsWithCredits = models.map((item) => ({
    ...item,
    credits: calcVideoCredits({
      model: item.id,
      resolution,
      duration,
    }),
  }));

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
    const params = new URLSearchParams(window.location.search);
    const boutiqueId = params.get("boutique");
    if (boutiqueId) {
      const bt = getBoutiqueTemplate(boutiqueId);
      if (bt) {
        const filled = fillPromptTemplate(bt.promptTemplate, {
          productName: "【请替换为商品名】",
          sellingPoints: ["卖点一", "卖点二", "卖点三"],
          categoryLabel: bt.categoryLabel,
        });
        setPrompt(filled.slice(0, PROMPT_MAX));
        setCharCount(Math.min(filled.length, PROMPT_MAX));
        setPolished(true);
        setEnhanceSource("template");
        setSelectedModel(bt.defaults.model);
        setDuration(String(bt.defaults.duration));
        setResolution(normalizeVideoResolution(bt.defaults.resolution));
        setAspectRatio(bt.defaults.aspectRatio);
        setMode("image2video");
        setWizardOpen(true);
        toast.success(`已载入「${bt.title}」，请填写品名卖点并上传图片1`);
        return;
      }
    }

    const templateId = params.get("template");
    if (!templateId) return;
    fetch(`/api/templates/${templateId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }) => {
        const cfg = data.config || {};
        setTemplate({ id: data.id, title: data.title, scriptSkeleton: cfg.scriptSkeleton });
        if (cfg.duration) setDuration(String(cfg.duration));
        if (cfg.aspectRatio) setAspectRatio(cfg.aspectRatio);
        if (cfg.resolution) setResolution(normalizeVideoResolution(String(cfg.resolution)));
        if (cfg.model) setSelectedModel(String(cfg.model));
        const skeleton = typeof cfg.promptTemplate === "string"
          ? cfg.promptTemplate
          : typeof cfg.scriptSkeleton === "string"
            ? cfg.scriptSkeleton
            : data.description;
        if (skeleton) {
          setPrompt(String(skeleton).slice(0, PROMPT_MAX));
          setCharCount(Math.min(String(skeleton).length, PROMPT_MAX));
          setPolished(true);
          setEnhanceSource("template");
        }
        setMode("image2video");
        toast.success(`已应用模板「${data.title}」`);
      })
      .catch(() => toast.error("模板加载失败"));
  }, []);

  useEffect(() => {
    if (!enhancing) return;
    setEnhanceStep(0);
    setEnhanceElapsed(0);
    const steps = enhanceKind === "director" ? DIRECTOR_STEPS : ENHANCE_STEPS;
    const started = Date.now();
    const tick = setInterval(() => {
      const elapsed = Date.now() - started;
      setEnhanceElapsed(elapsed);
      let step = 0;
      for (let i = 0; i < steps.length; i++) {
        if (elapsed >= steps[i].atMs) step = i;
      }
      setEnhanceStep(step);
    }, 1000);
    return () => clearInterval(tick);
  }, [enhancing, enhanceKind]);

  useEffect(() => {
    const issues = validatePromptForSubmit(prompt, {
      imageMode: mode === "image2video",
      imageCount: images.length,
    });
    setPromptIssues(issues.filter((i) => i.code !== "empty"));
  }, [prompt, mode, images.length]);

  const applyQualityPreset = (key: QualityPreset) => {
    const p = QUALITY_PRESETS[key];
    setQualityPreset(key);
    setSelectedModel(p.model);
    setResolution(normalizeVideoResolution(p.resolution));
    setDuration(p.duration);
    setAspectRatio(p.aspectRatio);
    toast.success(`已切换：${p.label}（${p.hint}）`);
  };

  const clearPolish = () => {
    setPolished(false);
    setEnhanceSource(null);
  };

  const uploadImage = async (file: File) => {
    const preview = URL.createObjectURL(file);
    setImages((prev) => {
      if (prev.length >= 9) {
        URL.revokeObjectURL(preview);
        return prev;
      }
      return [...prev, { preview, url: null, uploading: true }];
    });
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
    const room = Math.max(0, 9 - images.length);
    if (room <= 0) {
      toast.error("参考图最多 9 张");
      return;
    }
    if (files.length > room) {
      toast.warning(`最多再传 ${room} 张，已截取前 ${room} 张`);
    }
    files.slice(0, room).forEach((f) => uploadImage(f));
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index]?.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const runPromptEnhance = async (apiMode: "enhance" | "director") => {
    if (!prompt.trim()) {
      toast.error("请先输入商品描述");
      return;
    }
    const ac = new AbortController();
    setEnhanceAbort(ac);
    setEnhanceKind(apiMode === "director" ? "director" : "polish");
    setEnhancing(true);
    try {
      const res = await fetch("/api/ai/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify({
          mode: apiMode,
          prompt,
          aspectRatio,
          duration: parseInt(duration),
          resolution,
          hasImage: mode === "image2video" && images.length > 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || (apiMode === "director" ? "导演重写失败" : "润色失败"));
        return;
      }
      const result = String(data.enhanced || "").trim();
      if (!result) {
        toast.error("结果为空");
        return;
      }
      setPrompt(result.slice(0, PROMPT_MAX));
      setCharCount(Math.min(result.length, PROMPT_MAX));
      setPolished(true);
      setEnhanceSource(data.source);
      const steps = apiMode === "director" ? DIRECTOR_STEPS : ENHANCE_STEPS;
      setEnhanceStep(steps.length - 1);
      if (data.source === "llm") {
        toast.success(
          apiMode === "director"
            ? "已导演重写并写回输入框，可改后点生成"
            : "已润色并写回输入框，可继续修改后点生成"
        );
      } else {
        toast.warning(`未改写成功，已保留原文：${data.fallbackReason || "未知原因"}`);
      }
    } catch (e: any) {
      if (e?.name !== "AbortError") toast.error("网络错误");
    } finally {
      setEnhancing(false);
      setEnhanceAbort(null);
    }
  };

  const handleEnhance = () => runPromptEnhance("enhance");
  const handleDirector = () => runPromptEnhance("director");

  /** 原文直投（不再英译）；已润色时跳过服务端规则包装 */
  const resolvePromptForSubmit = (): { prompt: string; skipEnhance: boolean } | null => {
    if (!prompt.trim()) {
      toast.error("请输入视频描述");
      return null;
    }
    return { prompt: prompt.trim(), skipEnhance: polished };
  };

  const handleGenerate = async () => {
    if (mode === "text2video" && !prompt.trim()) {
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
      if (images.some((img) => !img.url)) {
        toast.error("有图片上传失败，请删除后重传");
        return;
      }
      if (images.length > 1 && !selectedModel.startsWith("seedance-2")) {
        toast.error("多图参考仅 Seedance 2.0 系列支持，请改选 2.0 或只保留一张图");
        return;
      }
    }

    const resolved = resolvePromptForSubmit();
    if (!resolved) return;

    const issues = validatePromptForSubmit(resolved.prompt, {
      imageMode: mode === "image2video",
      imageCount: images.length,
    });
    setPromptIssues(issues.filter((i) => i.code !== "empty"));
    if (hasBlockingIssues(issues)) {
      toast.error(issues.find((i) => i.level === "error")?.message || "请先修正文案问题");
      return;
    }
    const warnings = issues.filter((i) => i.level === "warning");
    if (warnings.length) {
      toast.warning(warnings[0].message);
    }

    const imageUrls =
      mode === "image2video" ? images.map((img) => img.url!).filter(Boolean) : [];

    setGenerating(true);
    setTaskStatus({ status: "pending", progress: 0 });
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          model: selectedModel,
          prompt: resolved.prompt || null,
          skipEnhance: resolved.skipEnhance,
          imageUrl: imageUrls[0] || null,
          imageUrls: imageUrls.length ? imageUrls : null,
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
          model: selectedModel,
          createdAt: new Date().toISOString(),
          progress: 0,
          inputConfig: {
            prompt: prompt.trim(),
            aspectRatio,
            duration: parseInt(duration),
            resolution,
            model: selectedModel,
            imageUrl: imageUrls[0],
            imageUrls: imageUrls.length ? imageUrls : undefined,
          },
        },
        ...prev,
      ]);
      setTaskStatus({ taskId, status: "pending", progress: 0 });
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
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const copyPrompt = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("已复制提示词");
    } catch {
      toast.error("复制失败");
    }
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
      {/* AI 润色 / 导演重写蒙层 */}
      {enhancing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-card shadow-2xl p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] bg-clip-text text-transparent">
                  {enhanceKind === "director" ? "正在导演重写" : "正在 AI 润色"}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  预计约 1–3 分钟 · 已用时 {elapsedLabel}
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
              {(enhanceKind === "director" ? DIRECTOR_STEPS : ENHANCE_STEPS).map((item, i) => {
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
              完成后会覆盖输入框；点「生成」时按当前原文直接投稿（不再英译）。
            </p>
          </div>
        </div>
      )}

      <EcommerceWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        hasImage={mode === "image2video" && images.length > 0}
        aspectRatio={aspectRatio}
        duration={parseInt(duration) || 15}
        onApply={(result) => {
          const text = result.prompt.slice(0, PROMPT_MAX);
          setPrompt(text);
          setCharCount(text.length);
          setPolished(true);
          setEnhanceSource(result.source);
          if (result.defaults) {
            setSelectedModel(result.defaults.model);
            setDuration(String(result.defaults.duration));
            setResolution(normalizeVideoResolution(result.defaults.resolution));
            setAspectRatio(result.defaults.aspectRatio);
            if (result.defaults.resolution === "1080P" && result.defaults.model === "seedance-2.0") {
              setQualityPreset("final");
            } else if (result.defaults.model.includes("fast")) {
              setQualityPreset("test");
            }
          }
          if (mode !== "image2video") setMode("image2video");
          toast.success("导演稿已写入输入框，上传图片1 后可生成");
        }}
      />

      <CreateShell
        active="video"
        title="视频创作"
        left={
          <>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(QUALITY_PRESETS) as QualityPreset[]).map((key) => {
                const p = QUALITY_PRESETS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={generating || enhancing}
                    onClick={() => applyQualityPreset(key)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-left text-[11px] transition",
                      qualityPreset === key
                        ? "bg-[#313436] text-white ring-1 ring-white/15"
                        : "bg-white/5 text-[#b0b4ba] hover:bg-white/10 hover:text-[#edeef0]"
                    )}
                  >
                    <span className="font-medium">{p.label}</span>
                    <span className="ml-1.5 text-white/35">{p.hint}</span>
                  </button>
                );
              })}
            </div>

            <ModelPicker
              value={selectedModel}
              models={modelsWithCredits}
              onChange={(id) => {
                setSelectedModel(id);
                setQualityPreset(
                  id === "seedance-2.0-fast" && resolution === "720P"
                    ? "test"
                    : id === "seedance-2.0" && resolution === "1080P"
                      ? "final"
                      : resolution === "480P"
                        ? "economy"
                        : qualityPreset
                );
              }}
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

            {mode === "image2video" && (
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#edeef0]">上传参考图</p>
                  <span className="text-[11px] text-[#b0b4ba]">
                    {images.length}/9 · Seedance 2.0 支持多图
                  </span>
                </div>
                {images.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {images.map((img, i) => (
                      <div key={img.preview} className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.preview}
                          alt={`图片${i + 1}`}
                          className={cn(
                            "h-[120px] w-[120px] rounded-xl object-cover ring-1 ring-white/10",
                            img.uploading && "opacity-50"
                          )}
                        />
                        <span className="absolute left-1.5 top-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          图片{i + 1}
                        </span>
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
                    {images.length < 9 && (
                      <label className="flex h-[120px] w-[120px] cursor-pointer items-center justify-center rounded-xl border border-dashed border-white/15 text-[#b0b4ba] hover:border-white/30 hover:text-[#edeef0]">
                        <Upload className="h-6 w-6" />
                        <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                      </label>
                    )}
                  </div>
                ) : (
                  <label className="flex h-[120px] w-[120px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 text-[#b0b4ba] transition hover:border-white/30 hover:text-[#edeef0]">
                    <Upload className="h-6 w-6" />
                    <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                  </label>
                )}
                <p className="mt-2 text-[11px] leading-relaxed text-[#b0b4ba]">
                  商品白底主图请放第一张（图片1）；提示词用「图片1」「图片2」指代。单图按首帧锁定，多图请选 Seedance 2.0。
                </p>
              </div>
            )}

            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-[#edeef0]">商品描述</p>
                  {polished && (
                    <span className="rounded-full bg-[var(--brand-g1)]/15 px-2 py-0.5 text-[10px] text-[var(--brand-active)]">
                      已改写{enhanceSource === "rules" || enhanceSource === "template" ? "·模板" : ""}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setWizardOpen(true)}
                    disabled={generating || enhancing}
                    className="inline-flex items-center gap-1 text-xs text-[#b0b4ba] hover:text-[#edeef0] disabled:opacity-40"
                  >
                    <LayoutTemplate className="h-3.5 w-3.5" />
                    电商向导
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const s = suggestions[Math.floor(Math.random() * suggestions.length)];
                      setPrompt(s.prompt);
                      setCharCount(s.prompt.length);
                      clearPolish();
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#b0b4ba] hover:text-[#edeef0]"
                  >
                    <Dices className="h-3.5 w-3.5" />
                    随机灵感
                  </button>
                </div>
              </div>
              <div
                className={cn(
                  "rounded-xl border bg-[#0c0c0e]/40",
                  polished ? "border-[var(--brand-g1)]/35" : "border-[#272a2d]"
                )}
              >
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
                  maxLength={PROMPT_MAX}
                  className="min-h-[160px] resize-y border-0 bg-transparent px-4 py-3.5 text-sm leading-relaxed text-[#edeef0] placeholder:text-white/30 focus-visible:ring-0"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleEnhance}
                      disabled={enhancing || generating || !prompt.trim()}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition",
                        "border border-[var(--brand-g1)]/35 bg-[var(--brand-g1)]/10 text-[var(--brand-active)]",
                        "hover:bg-[var(--brand-g1)]/18 disabled:pointer-events-none disabled:opacity-40"
                      )}
                    >
                      {enhancing && enhanceKind === "polish" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="h-3.5 w-3.5" />
                      )}
                      {enhancing && enhanceKind === "polish" ? "润色中…" : "AI 润色"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDirector}
                      disabled={enhancing || generating || !prompt.trim()}
                      className={cn(
                        "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition",
                        "border border-white/15 bg-white/5 text-[#edeef0]",
                        "hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40"
                      )}
                    >
                      {enhancing && enhanceKind === "director" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Clapperboard className="h-3.5 w-3.5" />
                      )}
                      {enhancing && enhanceKind === "director" ? "重写中…" : "导演重写"}
                    </button>
                  </div>
                  <span className="text-[11px] tabular-nums text-white/25">
                    {charCount}/{PROMPT_MAX}
                  </span>
                </div>
              </div>
              {promptIssues.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {promptIssues.slice(0, 3).map((issue) => (
                    <li
                      key={issue.code}
                      className={cn(
                        "text-[11px] leading-relaxed",
                        issue.level === "error" && "text-red-400",
                        issue.level === "warning" && "text-amber-200/90",
                        issue.level === "info" && "text-[#b0b4ba]"
                      )}
                    >
                      {issue.level === "error" ? "· " : "· "}
                      {issue.message}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11px] leading-relaxed text-[#b0b4ba]">
                「AI 润色」轻改通顺；「导演重写」按带货黄金三段重组（含图片1锁定与强制约束）。生成时按原文直投。
              </p>
            </div>
          </>
        }
        footer={
          <div className="space-y-2">
            <CreateActionBar
              duration={duration}
              resolution={resolution}
              aspectRatio={aspectRatio}
              credits={currentCredits}
              disabled={generating || enhancing}
              loadingLabel={
                generating
                  ? `生成中 ${taskStatus?.progress || 0}%`
                  : enhancing
                    ? "润色中…"
                    : null
              }
              onDurationChange={setDuration}
              onResolutionChange={(v) => setResolution(normalizeVideoResolution(v))}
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
                const cfg = h.inputConfig || {};
                const promptText = typeof cfg.prompt === "string" ? cfg.prompt : "";
                const mid = cfg.model || h.model;
                const created = new Date(h.createdAt);
                const dateLabel = Number.isNaN(created.getTime())
                  ? ""
                  : `${String(created.getMonth() + 1).padStart(2, "0")}-${String(created.getDate()).padStart(2, "0")} ${String(created.getHours()).padStart(2, "0")}:${String(created.getMinutes()).padStart(2, "0")}`;
                const cardProgress =
                  (taskStatus?.taskId === h.id ? taskStatus?.progress : h.progress) || 0;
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
                        <Video className="h-4 w-4 shrink-0 text-[#edeef0]" />
                        <span className="shrink-0 text-sm font-semibold text-[#edeef0]">视频创作</span>
                        <span className="inline-flex rounded-lg bg-[rgba(221,234,248,0.08)] px-2 py-1 text-xs text-[#b0b4ba]">
                          {modelLabel(mid)} · {h.type === "image2video" ? "图生视频" : "文生视频"}
                        </span>
                        {(cfg.duration || cfg.resolution || cfg.aspectRatio) && (
                          <span className="inline-flex rounded-lg bg-[rgba(221,234,248,0.08)] px-2 py-1 text-xs text-[#b0b4ba]">
                            {[
                              cfg.duration ? `${cfg.duration}s` : null,
                              cfg.resolution,
                              cfg.aspectRatio,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-xs text-[#b0b4ba]">{dateLabel}</span>
                    </header>

                    {promptText && (
                      <div className="flex items-start gap-2 px-2 py-2">
                        <p
                          className="min-w-0 flex-1 truncate text-sm leading-6 text-[#b0b4ba]"
                          title={promptText}
                        >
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
                          <GenerationMask kind="video" progress={cardProgress}>
                            <button
                              type="button"
                              className="pointer-events-auto absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-red-500/20 px-3 py-1 text-xs text-red-300 ring-1 ring-red-500/30 hover:bg-red-500/30"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteOne(h);
                              }}
                            >
                              停止生成
                            </button>
                          </GenerationMask>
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
