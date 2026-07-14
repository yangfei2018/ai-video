"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Upload, Image as ImageIcon, Type, Play, Loader2, XCircle, Clock,
  Wand2, Dices, Film, History, Sparkles, X, Check, ChevronDown, ChevronUp,
  LayoutDashboard, Library, Zap, RectangleVertical, RectangleHorizontal, Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ACCENT = "text-[#c8f531]";
const ACCENT_BG = "bg-[#c8f531]";
const ACCENT_SOFT = "bg-[#c8f531]/15 text-[#c8f531]";

const models = [
  { id: "seedance-2.0", name: "Seedance 2.0", credits: 15, desc: "旗舰多模态音视频" },
  { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", credits: 12, desc: "加速版" },
  { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", credits: 8, desc: "性价比" },
  { id: "seedance-1.0-pro", name: "Seedance 1.0 Pro", credits: 6, desc: "经典旗舰" },
  { id: "seedance-1.0-pro-fast", name: "Seedance 1.0 Pro Fast", credits: 4, desc: "快速" },
];

const durations = ["5", "10", "15"];
const resolutions = ["480P", "720P", "1080P", "4K"];
const ratios = [
  { id: "9:16", label: "9:16", icon: RectangleVertical },
  { id: "16:9", label: "16:9", icon: RectangleHorizontal },
  { id: "1:1", label: "1:1", icon: Square },
  { id: "4:3", label: "4:3", icon: RectangleHorizontal },
];

const suggestions = [
  { label: "夏季连衣裙", prompt: "夏季碎花连衣裙，轻薄透气雪纺面料，收腰显瘦，适合海边度假" },
  { label: "精华液", prompt: "玻尿酸补水精华液，质地清爽易吸收，敏感肌可用，7天见效" },
  { label: "蓝牙耳机", prompt: "主动降噪蓝牙耳机，40小时长续航，金属机身质感，运动防汗" },
];

/** 实测 LLM 常需 1–3 分钟；步骤时间拉长，避免用户以为 15 秒能完成 */
const ENHANCE_STEPS = [
  { label: "理解你的需求", atMs: 0 },
  { label: "解析商品信息、提炼卖点", atMs: 25_000 },
  { label: "设计分镜与运镜", atMs: 70_000 },
  { label: "生成中文可读稿与英文投稿稿", atMs: 120_000 },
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
  type: string;
  modelId: string | null;
  status: string;
  progress: number;
  outputVideoUrl: string | null;
  inputConfig: { prompt?: string; duration?: number; resolution?: string; aspectRatio?: string };
  createdAt: string;
  errorMessage?: string | null;
}

function Segmented({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-white/5 p-0.5 gap-0.5">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={cn(
            "px-3 py-1.5 text-xs rounded-md transition-colors",
            value === opt ? cn(ACCENT_BG, "text-black font-semibold") : "text-white/55 hover:text-white hover:bg-white/5"
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export default function CreatePage() {
  const [mode, setMode] = useState("text2video");
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [selectedModel, setSelectedModel] = useState("seedance-2.0");
  const [duration, setDuration] = useState("10");
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [resolution, setResolution] = useState("720P");
  const [generating, setGenerating] = useState(false);
  const [taskStatus, setTaskStatus] = useState<any>(null);

  const [enhancing, setEnhancing] = useState(false);
  const [enhanceStep, setEnhanceStep] = useState(0);
  const [enhanceElapsed, setEnhanceElapsed] = useState(0);
  const [englishScript, setEnglishScript] = useState<string | null>(null);
  const [chineseScript, setChineseScript] = useState<string | null>(null);
  const [zhDirty, setZhDirty] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [enhanceSource, setEnhanceSource] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [enhanceAbort, setEnhanceAbort] = useState<AbortController | null>(null);

  const [template, setTemplate] = useState<TemplateInfo | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const m = models.find((x) => x.id === selectedModel);
  const hasScript = chineseScript !== null || englishScript !== null;

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/tasks?pageSize=8");
      if (!res.ok) return;
      const data = await res.json();
      setHistory(data.data || []);
    } catch {
      /* ignore */
    } finally {
      setHistoryLoading(false);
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
        if (data.description) setPrompt(data.description);
        toast.success(`已应用模板「${data.title}」`);
      })
      .catch(() => toast.error("模板加载失败"));
  }, []);

  // 增强中：缓慢推步骤 + 显示已用时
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
    setShowEnglish(false);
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
    e.target.value = "";
    files.forEach((f) => uploadImage(f));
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
      toast.success(data.source === "llm" ? "分镜已就绪，可改中文后生成" : `已降级模板脚本：${data.fallbackReason || ""}`);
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

  const pollTaskStatus = async (taskId: string) => {
    for (let i = 0; i < 180; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const res = await fetch("/api/ai/task/" + taskId);
        const data = await res.json();
        setTaskStatus(data);
        if (data.status === "completed") {
          setGenerating(false);
          toast.success("生成完成");
          loadHistory();
          return;
        }
        if (data.status === "failed") {
          setGenerating(false);
          toast.error(data.error || "生成失败");
          loadHistory();
          return;
        }
      } catch {}
    }
    setGenerating(false);
    toast.error("生成超时");
  };

  const handleGenerate = async () => {
    if (mode === "text2video" && !prompt.trim() && !englishScript?.trim()) {
      toast.error("请输入视频描述");
      return;
    }
    if (mode === "image2video") {
      if (images.length === 0) {
        toast.error("请上传素材图片");
        return;
      }
      if (images.some((img) => img.uploading)) {
        toast.error("图片上传中");
        return;
      }
      if (!images[0].url) {
        toast.error("图片上传失败");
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
          videoMode: "standard",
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
      loadHistory();
      pollTaskStatus(taskId);
    } catch {
      toast.error("网络错误");
      setGenerating(false);
    }
  };

  const progressPct = enhancing
    ? Math.min(94, 6 + (enhanceElapsed / 180_000) * 88)
    : 0;

  const elapsedLabel = (() => {
    const s = Math.floor(enhanceElapsed / 1000);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m > 0 ? `${m}分${r}秒` : `${r}秒`;
  })();

  const navItems = [
    { href: "/create", label: "视频创作", icon: Film, active: true },
    { href: "/templates", label: "模板市场", icon: Library },
    { href: "/dashboard", label: "工作台", icon: LayoutDashboard },
    { href: "/dashboard/generations", label: "我的成片", icon: History },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0c0c0e] text-white -mt-0">
      {/* 设计分镜蒙层：按 1–3 分钟预期 */}
      {enhancing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#16171b] shadow-2xl p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className={cn("text-lg font-semibold", ACCENT)}>正在设计提示词</h2>
                <p className="text-xs text-white/45 mt-1">
                  预计 1–3 分钟 · 已用时 {elapsedLabel}
                </p>
              </div>
              <button
                onClick={() => {
                  enhanceAbort?.abort();
                  setEnhancing(false);
                  setEnhanceAbort(null);
                }}
                className="text-xs text-white/40 hover:text-white px-2 py-1 rounded-md hover:bg-white/5"
              >
                停止
              </button>
            </div>
            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden mb-5">
              <div
                className={cn("h-full rounded-full transition-all duration-1000 ease-out", ACCENT_BG)}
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
                        done || active ? "border-[#c8f531] text-[#c8f531]" : "border-white/15 text-white/25",
                        done && "bg-[#c8f531]/20"
                      )}
                    >
                      {done ? <Check className="h-3 w-3" /> : active ? <Loader2 className="h-3 w-3 animate-spin" /> : i + 1}
                    </span>
                    <span className={done || active ? "text-white/85" : "text-white/35"}>{item.label}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-[11px] text-white/35 leading-relaxed">
              AI 导演需要调用大模型写完整分镜，高峰期可能接近 3 分钟，请耐心等待，完成后会自动关闭。
            </p>
          </div>
        </div>
      )}

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* 左侧导航 */}
        <aside className="hidden lg:flex w-[200px] shrink-0 flex-col border-r border-white/[0.06] bg-[#0a0a0c] px-3 py-5">
          <div className="px-2 mb-6 flex items-center gap-2">
            <div className={cn("h-7 w-7 rounded-md flex items-center justify-center", ACCENT_BG)}>
              <Zap className="h-4 w-4 text-black" />
            </div>
            <span className="font-semibold text-sm tracking-wide">创作台</span>
          </div>
          <nav className="space-y-1 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors",
                    item.active ? cn(ACCENT_SOFT, "font-medium") : "text-white/50 hover:text-white hover:bg-white/5"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <Link href="/pricing" className="mt-auto mx-1 rounded-xl border border-white/8 bg-white/[0.03] p-3 text-xs text-white/50 hover:border-white/15">
            积分不足？<span className={ACCENT}>去充值</span>
          </Link>
        </aside>

        {/* 中间创作区 */}
        <section className="flex-1 min-w-0 flex flex-col">
          <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5">
            <div className="mx-auto max-w-[640px] rounded-2xl border border-white/[0.08] bg-[#141518] overflow-hidden">
              {/* 模型 */}
              <div className="px-5 pt-5 pb-3 border-b border-white/[0.06]">
                <Select value={selectedModel} onValueChange={(v) => v && setSelectedModel(v)}>
                  <SelectTrigger className="h-14 border-white/8 bg-white/[0.03] rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {models.map((x) => (
                      <SelectItem key={x.id} value={x.id}>
                        <span className="flex items-center gap-3">
                          <span className="font-medium">{x.name}</span>
                          <span className="text-xs text-white/40">{x.desc}</span>
                          <Badge className={cn("text-[10px] border-0 ml-auto", ACCENT_SOFT)}>{x.credits}积分</Badge>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 模式 */}
              <div className="px-5 pt-4 flex gap-1">
                {[
                  { id: "text2video", label: "文生视频", icon: Type },
                  { id: "image2video", label: "图生视频", icon: ImageIcon },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setMode(tab.id)}
                      className={cn(
                        "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-colors",
                        active ? cn(ACCENT_SOFT, "font-medium") : "text-white/45 hover:text-white/80 hover:bg-white/5"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* 素材 / 描述 */}
              <div className="px-5 py-4 space-y-4">
                {mode === "image2video" && (
                  <div>
                    <p className="text-xs text-white/40 mb-2">上传素材</p>
                    {images.length > 0 ? (
                      <div className="flex gap-2 flex-wrap">
                        {images.map((img, i) => (
                          <div key={img.preview} className="relative">
                            <img src={img.preview} alt="" className={cn("h-20 w-20 object-cover rounded-lg", img.uploading && "opacity-50")} />
                            {img.uploading && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <Loader2 className="h-5 w-5 animate-spin" />
                              </div>
                            )}
                            <button
                              onClick={() => {
                                URL.revokeObjectURL(img.preview);
                                setImages((prev) => prev.filter((_, idx) => idx !== i));
                              }}
                              className="absolute -top-1.5 -right-1.5 rounded-full bg-red-500 p-0.5"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <label className="flex h-20 w-20 items-center justify-center rounded-lg border border-dashed border-white/15 text-white/30 hover:border-white/30 cursor-pointer">
                          <Upload className="h-5 w-5" />
                          <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
                        </label>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-2 h-28 rounded-xl border border-dashed border-white/15 text-white/40 hover:border-[#c8f531]/40 hover:text-white/70 cursor-pointer transition-colors">
                        <Upload className="h-6 w-6" />
                        <span className="text-xs">点击上传商品图</span>
                        <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageChange} />
                      </label>
                    )}
                  </div>
                )}

                <div>
                  <Textarea
                    placeholder="描述商品和卖点，例如：夏季碎花连衣裙，轻薄透气，收腰显瘦…"
                    value={prompt}
                    onChange={(e) => {
                      setPrompt(e.target.value);
                      if (hasScript) clearScripts();
                    }}
                    rows={3}
                    className="border border-white/8 bg-white/[0.03] rounded-xl resize-none text-sm placeholder:text-white/25 focus-visible:ring-[#c8f531]/30 min-h-[88px]"
                  />
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={handleEnhance}
                      disabled={enhancing || generating || syncing}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                        ACCENT_SOFT,
                        "hover:bg-[#c8f531]/25 disabled:opacity-50"
                      )}
                    >
                      {enhancing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                      AI 设计分镜
                    </button>
                    <button
                      onClick={() => {
                        const s = suggestions[Math.floor(Math.random() * suggestions.length)];
                        setPrompt(s.prompt);
                        clearScripts();
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/40 hover:text-white hover:bg-white/5"
                    >
                      <Dices className="h-3 w-3" />
                      灵感
                    </button>
                    <div className="flex gap-1.5 ml-auto">
                      {suggestions.map((s) => (
                        <button
                          key={s.label}
                          onClick={() => {
                            setPrompt(s.prompt);
                            clearScripts();
                          }}
                          className="hidden sm:inline text-[10px] px-2 py-1 rounded-md bg-white/5 text-white/45 hover:text-white/80"
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {template && (
                  <div className="flex items-center gap-2 text-xs text-white/50 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/8">
                    <Sparkles className={cn("h-3.5 w-3.5", ACCENT)} />
                    模板：{template.title}
                    <button onClick={() => setTemplate(null)} className="ml-auto hover:text-white">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* 中文分镜 */}
                {hasScript && (
                  <div className="rounded-xl border border-[#c8f531]/25 bg-[#c8f531]/5 overflow-hidden">
                    <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
                      <Sparkles className={cn("h-3.5 w-3.5", ACCENT)} />
                      <span className="text-xs font-medium">分镜脚本（中文可编辑）</span>
                      <Badge className={cn("text-[10px] border-0", ACCENT_SOFT)}>
                        {enhanceSource === "llm" ? "AI 导演" : "模板"}
                      </Badge>
                      {zhDirty && <Badge className="text-[10px] border-0 bg-amber-500/20 text-amber-300">已改 · 生成前同步</Badge>}
                      <button onClick={clearScripts} className="ml-auto text-white/35 hover:text-white">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="p-3">
                      <Textarea
                        value={chineseScript || ""}
                        onChange={(e) => {
                          setChineseScript(e.target.value);
                          setZhDirty(true);
                        }}
                        rows={8}
                        className="border-0 bg-transparent resize-y p-0 text-sm leading-relaxed focus-visible:ring-0 min-h-[140px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEnglish((v) => !v)}
                        className="mt-2 flex items-center gap-1 text-[11px] text-white/40 hover:text-white/70"
                      >
                        {showEnglish ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {showEnglish ? "收起英文投稿稿" : "查看英文投稿稿"}
                      </button>
                      {showEnglish && (
                        <pre className="mt-2 max-h-36 overflow-auto rounded-lg bg-black/30 p-2.5 text-[11px] text-white/45 whitespace-pre-wrap">
                          {englishScript}
                        </pre>
                      )}
                    </div>
                  </div>
                )}

                {/* 参数：分段控件 */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-white/40 shrink-0">时长</span>
                    <Segmented options={durations.map((d) => `${d}s`)} value={`${duration}s`} onChange={(v) => setDuration(v.replace("s", ""))} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-white/40 shrink-0">分辨率</span>
                    <Segmented options={resolutions} value={resolution} onChange={setResolution} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-white/40 shrink-0">比例</span>
                    <div className="inline-flex rounded-lg bg-white/5 p-0.5 gap-0.5">
                      {ratios.map((r) => {
                        const Icon = r.icon;
                        const active = aspectRatio === r.id;
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setAspectRatio(r.id)}
                            title={r.label}
                            className={cn(
                              "flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] transition-colors",
                              active ? cn(ACCENT_BG, "text-black font-semibold") : "text-white/50 hover:text-white"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {r.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* 底部生成条 */}
              <div className="sticky bottom-0 flex items-center justify-between gap-3 px-5 py-4 border-t border-white/[0.06] bg-[#141518]/95 backdrop-blur">
                <div className="text-xs text-white/45 flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" />
                  {duration}s · {resolution} · {aspectRatio}
                  {hasScript && !zhDirty && <span className={ACCENT}>· 已就绪</span>}
                  {zhDirty && <span className="text-amber-300">· 待同步英文</span>}
                </div>
                <Button
                  onClick={handleGenerate}
                  disabled={generating || enhancing || syncing}
                  className={cn(
                    "h-11 px-6 gap-2 font-semibold text-black shadow-lg shadow-[#c8f531]/20 hover:brightness-110",
                    ACCENT_BG
                  )}
                >
                  {syncing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      同步英文…
                    </>
                  ) : generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {taskStatus?.progress || 0}%
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4 fill-black" />
                      生成
                      <span className="opacity-70 text-xs">{m?.credits}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* 右侧历史流 */}
        <aside className="hidden xl:flex w-[360px] shrink-0 flex-col border-l border-white/[0.06] bg-[#0a0a0c]">
          <div className="flex items-center justify-between px-4 py-4 border-b border-white/[0.06]">
            <span className="text-sm font-medium">生成记录</span>
            <Link href="/dashboard/generations" className={cn("text-xs", ACCENT)}>
              全部
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {historyLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-white/30" />
              </div>
            ) : history.length === 0 ? (
              <p className="text-center text-xs text-white/35 py-12">还没有成片，生成后会显示在这里</p>
            ) : (
              history.map((item) => {
                const cfg = item.inputConfig || {};
                const promptPreview = (cfg.prompt || "").slice(0, 80);
                return (
                  <div key={item.id} className="rounded-xl border border-white/[0.06] bg-[#141518] overflow-hidden">
                    <div className="px-3 pt-3 pb-2">
                      <div className="flex items-center gap-2 text-[10px] text-white/40 mb-1.5">
                        <span>{item.modelId || "seedance"}</span>
                        <span>·</span>
                        <span>{item.type === "image2video" ? "图生" : "文生"}</span>
                        <span>·</span>
                        <span>
                          {cfg.duration || "-"}s {cfg.resolution} {cfg.aspectRatio}
                        </span>
                        <Badge
                          className={cn(
                            "ml-auto text-[9px] border-0",
                            item.status === "completed"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : item.status === "failed"
                                ? "bg-red-500/20 text-red-400"
                                : ACCENT_SOFT
                          )}
                        >
                          {item.status === "completed" ? "完成" : item.status === "failed" ? "失败" : `${item.progress || 0}%`}
                        </Badge>
                      </div>
                      {promptPreview && <p className="text-[11px] text-white/55 line-clamp-2 leading-relaxed mb-2">{promptPreview}</p>}
                    </div>
                    <div className="aspect-[9/16] max-h-[280px] bg-black/40 relative mx-3 mb-3 rounded-lg overflow-hidden">
                      {item.status === "completed" && item.outputVideoUrl ? (
                        <video src={item.outputVideoUrl} controls className="w-full h-full object-cover" />
                      ) : item.status === "failed" ? (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-red-400/80 px-4 text-center">
                          {item.errorMessage || "生成失败"}
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white/40">
                          <Loader2 className="h-6 w-6 animate-spin" />
                          <span className="text-xs">{item.progress || 0}%</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>

      {/* 右侧预览（移动端：生成中浮层） */}
      {generating && taskStatus?.status !== "completed" && (
        <div className="xl:hidden fixed bottom-4 right-4 z-40 rounded-xl border border-white/10 bg-[#16171b] px-4 py-3 shadow-xl flex items-center gap-3">
          <Loader2 className={cn("h-5 w-5 animate-spin", ACCENT)} />
          <div className="text-xs">
            <p className="font-medium">生成中</p>
            <p className="text-white/45">{taskStatus?.progress || 0}%</p>
          </div>
        </div>
      )}
    </div>
  );
}
