"use client";

import { useEffect, useState } from "react";
import {
  Upload, Image, Type, Play, Loader2, XCircle, Clock, Monitor,
  Wand2, Dices, Film, History, Sparkles, X, Check, ChevronDown, ChevronUp,
  RectangleVertical, RectangleHorizontal, Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const models = [
  { id: "seedance-2.0", name: "Seedance 2.0", credits: 15, desc: "最新旗舰 · 多模态音视频 · 推荐" },
  { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", credits: 12, desc: "加速版 · 快至30秒" },
  { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", credits: 8, desc: "轻量版 · 极致性价比" },
  { id: "seedance-1.0-pro", name: "Seedance 1.0 Pro", credits: 6, desc: "经典旗舰" },
  { id: "seedance-1.0-pro-fast", name: "Seedance 1.0 Pro Fast", credits: 4, desc: "快速生成" },
  { id: "seedance-1.0-lite-t2v", name: "Seedance 1.0 Lite (文生视频)", credits: 2, desc: "轻量文生" },
  { id: "seedance-1.0-lite-i2v", name: "Seedance 1.0 Lite (图生视频)", credits: 2, desc: "轻量图生" },
];

const videoModes = [
  { id: "standard", label: "标准模式", desc: "速度与质量均衡" },
  { id: "pro", label: "专业模式", desc: "最高画质输出", badge: "PRO" },
  { id: "fast", label: "极速模式", desc: "快速预览出片" },
];

const suggestions = [
  { label: "夏季连衣裙", prompt: "夏季碎花连衣裙，轻薄透气雪纺面料，收腰显瘦，适合海边度假", icon: "👗" },
  { label: "精华液", prompt: "玻尿酸补水精华液，质地清爽易吸收，敏感肌可用，7天见效", icon: "✨" },
  { label: "蓝牙耳机", prompt: "主动降噪蓝牙耳机，40小时长续航，金属机身质感，运动防汗", icon: "🎧" },
  { label: "手工曲奇", prompt: "黄油手工曲奇礼盒，酥脆浓香，进口原料，节日送礼首选", icon: "🍪" },
  { label: "轻奢项链", prompt: "S925纯银锁骨链，锆石镶嵌，精致小众设计，日常通勤百搭", icon: "💎" },
];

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

const btnHover = "transition-all duration-200 active:scale-[0.97]";
const cardHover = "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]";

/** 分段选择器：借鉴 wocreate 的 pill 样式，嵌入原有双栏布局 */
function Segmented({
  options,
  value,
  onChange,
  renderLabel,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  renderLabel?: (v: string) => string;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-secondary/80 p-1">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
              active
                ? "bg-card text-white shadow-sm ring-1 ring-primary/30"
                : "text-white/45 hover:text-white/80 hover:bg-white/5"
            )}
          >
            {renderLabel ? renderLabel(opt) : opt}
          </button>
        );
      })}
    </div>
  );
}

export default function CreatePage() {
  const [mode, setMode] = useState("text2video");
  const [prompt, setPrompt] = useState("");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [selectedModel, setSelectedModel] = useState("seedance-2.0");
  const [videoMode, setVideoMode] = useState("standard");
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
  const [showEnglish, setShowEnglish] = useState(false);
  const [enhanceSource, setEnhanceSource] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [enhanceAbort, setEnhanceAbort] = useState<AbortController | null>(null);
  const [template, setTemplate] = useState<TemplateInfo | null>(null);

  const hasScript = chineseScript !== null || englishScript !== null;
  const m = models.find((x) => x.id === selectedModel);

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
      if (data.source === "llm") {
        toast.success("分镜已就绪，可改中文稿后再生成");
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
          videoMode,
          templateId: template?.id || null,
          scriptSkeleton: template?.scriptSkeleton || undefined,
        }),
      });
      if (!res.ok) {
        toast.error((await res.json()).error || "生成失败");
        setGenerating(false);
        return;
      }
      pollTaskStatus((await res.json()).taskId);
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
        if (data.status === "completed") {
          setGenerating(false);
          toast.success("生成完成");
          return;
        }
        if (data.status === "failed") {
          setGenerating(false);
          toast.error(data.error || "生成失败");
          return;
        }
      } catch {}
    }
    setGenerating(false);
    toast.error("生成超时");
  };

  const progressPct = enhancing ? Math.min(94, 6 + (enhanceElapsed / 180_000) * 88) : 0;
  const elapsedLabel = (() => {
    const s = Math.floor(enhanceElapsed / 1000);
    const m = Math.floor(s / 60);
    return m > 0 ? `${m}分${s % 60}秒` : `${s}秒`;
  })();

  const ratioOptions = [
    { id: "9:16", icon: RectangleVertical },
    { id: "16:9", icon: RectangleHorizontal },
    { id: "1:1", icon: Square },
    { id: "4:3", icon: RectangleHorizontal },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* 设计分镜蒙层：保留 1–3 分钟预期，配色回归站点紫系 */}
      {enhancing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-card shadow-2xl p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold bg-gradient-to-r from-[#6366f1] to-[#a855f7] bg-clip-text text-transparent">
                  正在设计提示词
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  预计 1–3 分钟 · 已用时 {elapsedLabel}
                </p>
              </div>
              <button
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
                className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] transition-all duration-1000"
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
              AI 导演需调用大模型编写完整分镜，高峰期可能接近 3 分钟，完成后会自动关闭。
            </p>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1400px] px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold mb-1">AI 视频创作</h1>
            <p className="text-sm text-muted-foreground">输入卖点 → AI 写分镜 → 一键成片</p>
          </div>
          <Button variant="outline" size="sm" className={`gap-1.5 border-white/10 ${btnHover}`} asChild>
            <a href="/dashboard/generations">
              <History className="h-3.5 w-3.5" />
              我的视频
            </a>
          </Button>
        </div>

        {template && (
          <div className="flex items-center gap-2 mb-4 px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-sm">
            <Sparkles className="h-4 w-4 text-primary shrink-0" />
            <span>
              已应用模板：<span className="font-medium">{template.title}</span>
            </span>
            <button onClick={() => setTemplate(null)} className="ml-auto text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* 左侧配置 */}
          <div className="lg:col-span-3 space-y-5">
            {/* 文生 / 图生 */}
            <div className="flex gap-0.5 p-1 rounded-xl bg-secondary w-fit">
              {[
                { id: "text2video", label: "文生视频", icon: Type },
                { id: "image2video", label: "图生视频", icon: Image },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setMode(tab.id)}
                    className={cn(
                      "flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium",
                      btnHover,
                      mode === tab.id ? "bg-card text-white shadow-sm" : "text-white/50 hover:text-white/80 hover:bg-white/5"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 模型 */}
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 block">AI 模型</label>
              <Select value={selectedModel} onValueChange={(v) => v && setSelectedModel(v)}>
                <SelectTrigger className="h-12 bg-card border-white/5 rounded-xl text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {models.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      <span className="flex items-center gap-3">
                        <span>{x.name}</span>
                        <span className="text-xs text-muted-foreground">{x.desc}</span>
                        <Badge className="text-[10px] px-1.5 py-0 bg-primary/20 text-primary border-0 ml-auto">{x.credits}积分</Badge>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 视频模式 */}
            <div>
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 block">视频模式</label>
              <div className="flex gap-2">
                {videoModes.map((x) => (
                  <button
                    key={x.id}
                    onClick={() => setVideoMode(x.id)}
                    className={cn(
                      "relative flex-1 p-3 rounded-xl border text-center",
                      cardHover,
                      videoMode === x.id
                        ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                        : "border-white/5 hover:border-white/15 bg-card"
                    )}
                  >
                    {x.badge && (
                      <span className="absolute -top-1.5 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary text-primary-foreground">
                        {x.badge}
                      </span>
                    )}
                    <div className="text-sm font-medium">{x.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{x.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 参数：分段控件（借鉴 wocreate，嵌入原布局） */}
            <div className="rounded-xl border border-white/5 bg-card p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  时长
                </span>
                <Segmented
                  options={["3", "5", "10", "15"]}
                  value={duration}
                  onChange={setDuration}
                  renderLabel={(v) => `${v}s`}
                />
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Monitor className="h-3.5 w-3.5" />
                  分辨率
                </span>
                <Segmented options={["480P", "720P", "1080P", "4K"]} value={resolution} onChange={setResolution} />
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span className="text-xs text-muted-foreground">比例</span>
                <div className="inline-flex flex-wrap gap-1 rounded-xl bg-secondary/80 p-1">
                  {ratioOptions.map((r) => {
                    const Icon = r.icon;
                    const active = aspectRatio === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setAspectRatio(r.id)}
                        className={cn(
                          "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all",
                          active ? "bg-card text-white shadow-sm ring-1 ring-primary/30" : "text-white/45 hover:text-white/80"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {r.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 描述 / 上传 */}
            <div className="bg-card border border-white/5 rounded-xl overflow-hidden">
              {mode === "image2video" && (
                <div className="p-4 border-b border-white/5">
                  {images.length > 0 ? (
                    <div className="flex gap-2 flex-wrap">
                      {images.map((img, i) => (
                        <div key={img.preview} className="relative">
                          <img src={img.preview} alt="" className={cn("h-20 rounded-lg", img.uploading && "opacity-50")} />
                          {img.uploading && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Loader2 className="h-5 w-5 animate-spin text-primary" />
                            </div>
                          )}
                          <button
                            onClick={() => removeImage(i)}
                            className={`absolute -top-2 -right-2 p-0.5 rounded-full bg-destructive text-white ${btnHover}`}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <label className={`flex items-center justify-center h-20 w-20 rounded-lg border-2 border-dashed border-white/10 text-white/30 hover:border-white/20 cursor-pointer ${btnHover}`}>
                        <Upload className="h-5 w-5" />
                        <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                      </label>
                    </div>
                  ) : (
                    <label className={`flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground cursor-pointer ${btnHover}`}>
                      <Upload className="h-4 w-4" />
                      点击上传商品图（白底、主体居中效果最佳）
                      <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                    </label>
                  )}
                </div>
              )}
              <div className="p-4">
                <Textarea
                  placeholder="描述商品和卖点，例如：夏季碎花连衣裙，轻薄透气，收腰显瘦…"
                  value={prompt}
                  onChange={(e) => {
                    setPrompt(e.target.value);
                    setCharCount(e.target.value.length);
                    if (hasScript) clearScripts();
                  }}
                  rows={4}
                  maxLength={2000}
                  className="border-0 bg-transparent resize-none p-0 text-base placeholder:text-white/25 focus-visible:ring-0 min-h-[100px]"
                />
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                  <button
                    onClick={handleEnhance}
                    disabled={enhancing || generating || syncing}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium",
                      btnHover,
                      enhancing ? "bg-primary/20 text-primary" : "text-white/50 hover:text-white hover:bg-white/10"
                    )}
                  >
                    {enhancing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                    {enhancing ? "设计中…" : "AI 设计分镜"}
                  </button>
                  <button
                    onClick={() => {
                      const s = suggestions[Math.floor(Math.random() * suggestions.length)];
                      setPrompt(s.prompt);
                      setCharCount(s.prompt.length);
                      clearScripts();
                    }}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/40 hover:text-white hover:bg-white/10 ${btnHover}`}
                  >
                    <Dices className="h-3 w-3" />
                    随机灵感
                  </button>
                  <span className="ml-auto text-xs text-white/25">{charCount}/2000</span>
                </div>
              </div>
            </div>

            {/* 中文分镜 */}
            {hasScript && (
              <div className="rounded-xl border border-primary/25 bg-card overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 bg-primary/5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-medium">分镜脚本（中文可编辑）</span>
                  <Badge className="text-[10px] px-1.5 py-0 bg-primary/20 text-primary border-0">
                    {enhanceSource === "llm" ? "AI 导演" : "模板引擎"}
                  </Badge>
                  {zhDirty && <Badge className="text-[10px] border-0 bg-amber-500/20 text-amber-300">已修改 · 生成前同步英文</Badge>}
                  <button onClick={clearScripts} className="ml-auto text-muted-foreground hover:text-foreground text-xs flex items-center gap-1">
                    <X className="h-3.5 w-3.5" />
                    弃用
                  </button>
                </div>
                <div className="p-4">
                  <Textarea
                    value={chineseScript || ""}
                    onChange={(e) => {
                      setChineseScript(e.target.value);
                      setZhDirty(true);
                    }}
                    rows={8}
                    className="border-0 bg-transparent resize-y p-0 text-sm leading-relaxed focus-visible:ring-0 min-h-[140px]"
                  />
                  <p className="text-[11px] text-muted-foreground mt-2">展示中文稿；生成时自动转为英文提交模型。</p>
                  <button
                    type="button"
                    onClick={() => setShowEnglish((v) => !v)}
                    className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {showEnglish ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {showEnglish ? "收起英文投稿稿" : "查看英文投稿稿（只读）"}
                  </button>
                  {showEnglish && (
                    <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-secondary/50 p-3 text-[11px] text-muted-foreground whitespace-pre-wrap">
                      {englishScript}
                    </pre>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setPrompt(s.prompt);
                    setCharCount(s.prompt.length);
                    clearScripts();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-white/5 text-xs text-white/60 hover:text-white hover:border-white/20 ${btnHover}`}
                >
                  <span>{s.icon}</span>
                  <span className="max-w-[120px] truncate">{s.label}</span>
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {hasScript && !enhancing && (
                <p className="text-xs text-primary/80 text-center">
                  {zhDirty ? "将先把中文改动同步为英文，再提交生成" : "将使用 AI 分镜英文稿生成"}
                </p>
              )}
              <Button
                size="lg"
                className={`w-full h-14 text-base gap-2 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-semibold shadow-lg shadow-[#6366f1]/20 ${btnHover}`}
                onClick={handleGenerate}
                disabled={generating || enhancing || syncing}
              >
                {syncing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    同步英文稿…
                  </>
                ) : generating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    生成中 {taskStatus?.progress || 0}%
                  </>
                ) : enhancing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    等待分镜设计…
                  </>
                ) : (
                  <>
                    <Film className="h-5 w-5" />
                    生成 {duration}秒 视频
                    <span className="ml-2 px-2 py-0.5 rounded-md bg-white/20 text-xs">{m?.credits} 积分</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* 右侧预览 */}
          <div className="lg:col-span-2">
            <div className="bg-card border border-white/5 rounded-2xl overflow-hidden sticky top-24">
              <div className="aspect-video bg-gradient-to-br from-secondary to-background flex items-center justify-center relative">
                {taskStatus?.status === "completed" && taskStatus.videoUrl ? (
                  <video src={taskStatus.videoUrl} controls className="w-full h-full object-cover" />
                ) : generating ? (
                  <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">{taskStatus?.progress || 0}%</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 border border-white/5 mx-auto mb-3 ${btnHover}`}>
                      <Play className="h-7 w-7 text-white/30 fill-white/30 ml-1" />
                    </div>
                    <p className="text-sm text-muted-foreground">视频预览</p>
                  </div>
                )}
              </div>
              <div className="p-5 border-t border-white/5">
                <div className="grid grid-cols-2 gap-y-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">模型</span>
                    <p className="font-medium mt-0.5">{m?.name || "-"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">类型</span>
                    <p className="font-medium mt-0.5">{mode === "text2video" ? "文生视频" : "图生视频"}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">时长</span>
                    <p className="font-medium mt-0.5">{duration}s</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">比例</span>
                    <p className="font-medium mt-0.5">{aspectRatio}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">分辨率</span>
                    <p className="font-medium mt-0.5">{resolution}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">积分</span>
                    <p className="font-medium mt-0.5 text-primary">{m?.credits || "-"}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">我的视频</h3>
                <a href="/dashboard/generations" className="text-xs text-primary hover:underline">
                  查看全部
                </a>
              </div>
              <p className="text-xs text-muted-foreground rounded-lg border border-white/5 bg-card/50 px-3 py-4 text-center">
                生成完成后可在「我的视频」查看历史成片
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
