"use client";

import { useEffect, useState } from "react";
import { Upload, Image, Type, Play, Loader2, XCircle, Clock, Grid3X3, Monitor, Wand2, Dices, Film, History, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const models = [
  { id: "seedance-2.0", name: "Seedance 2.0", credits: 15, desc: "最新旗舰 · 多模态音视频 · 推荐" },
  { id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", credits: 12, desc: "加速版 · 快至30秒" },
  { id: "seedance-2.0-mini", name: "Seedance 2.0 Mini", credits: 8, desc: "轻量版 · 极致性价比" },
  { id: "seedance-1.5-pro", name: "Seedance 1.5 Pro", credits: 10, desc: "支持有声视频" },
  { id: "seedance-1.0-pro", name: "Seedance 1.0 Pro", credits: 6, desc: "经典旗舰" },
  { id: "seedance-1.0-pro-fast", name: "Seedance 1.0 Pro Fast", credits: 4, desc: "快速生成" },
  { id: "seedance-1.0-lite-t2v", name: "Seedance 1.0 Lite (文生视频)", credits: 2, desc: "轻量文生" },
  { id: "seedance-1.0-lite-i2v", name: "Seedance 1.0 Lite (图生视频)", credits: 2, desc: "轻量图生" },
];

const videoModes = [
  { id: "standard", label: "标准模式", desc: "速度与质量均衡" },
  { id: "pro", label: "专业模式", desc: "最高画质输出", badge: "PRO" },
  { id: "fast", label: "极速模式", desc: "快速预览出片", badge: "" },
];

const suggestions = [
  { label: "夏季连衣裙", prompt: "夏季碎花连衣裙，轻薄透气雪纺面料，收腰显瘦，适合海边度假", icon: "👗" },
  { label: "精华液", prompt: "玻尿酸补水精华液，质地清爽易吸收，敏感肌可用，7天见效", icon: "✨" },
  { label: "蓝牙耳机", prompt: "主动降噪蓝牙耳机，40小时长续航，金属机身质感，运动防汗", icon: "🎧" },
  { label: "手工曲奇", prompt: "黄油手工曲奇礼盒，酥脆浓香，进口原料，节日送礼首选", icon: "🍪" },
  { label: "轻奢项链", prompt: "S925纯银锁骨链，锆石镶嵌，精致小众设计，日常通勤百搭", icon: "💎" },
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

// 通用 hover+press 样式
const btnHover = "transition-all duration-200 active:scale-[0.97]";
const cardHover = "transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98]";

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
  // 智能增强预览
  const [enhancing, setEnhancing] = useState(false);
  const [enhancedPrompt, setEnhancedPrompt] = useState<string | null>(null);
  const [enhancedPromptZh, setEnhancedPromptZh] = useState<string | null>(null);
  const [showZh, setShowZh] = useState(true); // 默认显示中文预览
  const [enhanceSource, setEnhanceSource] = useState<string | null>(null);
  // 模板进入
  const [template, setTemplate] = useState<TemplateInfo | null>(null);

  useEffect(() => {
    const templateId = new URLSearchParams(window.location.search).get("template");
    if (!templateId) return;
    fetch(`/api/templates/${templateId}`)
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }) => {
        const cfg = data.config || {};
        setTemplate({ id: data.id, title: data.title, scriptSkeleton: cfg.scriptSkeleton });
        if (cfg.duration) setDuration(String(cfg.duration));
        if (cfg.aspectRatio) setAspectRatio(cfg.aspectRatio);
        if (data.description) { setPrompt(data.description); setCharCount(data.description.length); }
        toast.success(`已应用模板「${data.title}」`);
      })
      .catch(() => toast.error("模板加载失败"));
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    e.target.value = "";
    files.forEach(f => uploadImage(f));
  };

  const uploadImage = async (file: File) => {
    const preview = URL.createObjectURL(file);
    setImages(prev => [...prev, { preview, url: null, uploading: true }]);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "上传失败");
      setImages(prev => prev.map(img => (img.preview === preview ? { ...img, url: data.url, uploading: false } : img)));
    } catch (err: any) {
      setImages(prev => prev.filter(img => img.preview !== preview));
      toast.error(err?.message || "图片上传失败");
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => {
      URL.revokeObjectURL(prev[index]?.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleEnhance = async () => {
    if (!prompt.trim()) { toast.error("请先输入商品描述"); return; }
    setEnhancing(true);
    // 增强中先展开占位区，避免只有小图标在转、用户以为没反应
    setEnhancedPrompt("");
    setEnhancedPromptZh(null);
    setEnhanceSource(null);
    const toastId = toast.loading("AI 导演正在编写分镜脚本，约需 5–15 秒…");
    try {
      const res = await fetch("/api/ai/enhance-prompt", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt, aspectRatio, duration: parseInt(duration), resolution,
          hasImage: mode === "image2video" && images.length > 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnhancedPrompt(null);
        toast.error(data.error || "增强失败", { id: toastId });
        return;
      }
      setEnhancedPrompt(data.enhanced);
      setEnhancedPromptZh(data.enhancedZh || null);
      setShowZh(Boolean(data.enhancedZh));
      setEnhanceSource(data.source);
      if (data.source === "llm") {
        toast.success("脚本已就绪，点击「生成」将直接使用下方英文脚本", { id: toastId });
      } else {
        toast.warning(`已降级为模板脚本：${data.fallbackReason || "未知原因"}`, { id: toastId });
      }
    } catch {
      setEnhancedPrompt(null);
      toast.error("网络错误", { id: toastId });
    }
    finally { setEnhancing(false); }
  };

  const handleGenerate = async () => {
    if (mode === "text2video" && !prompt.trim()) { toast.error("请输入视频描述"); return; }
    if (mode === "image2video") {
      if (images.length === 0) { toast.error("请上传素材图片"); return; }
      if (images.some(img => img.uploading)) { toast.error("图片上传中，请稍候"); return; }
      if (!images[0].url) { toast.error("图片上传失败，请重新上传"); return; }
    }
    setGenerating(true); setTaskStatus({ status: "pending", progress: 0 });
    try {
      // 用户已确认增强脚本时直接提交该脚本，skipEnhance 避免二次包装
      const useEnhanced = Boolean(enhancedPrompt?.trim());
      const res = await fetch("/api/ai/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: mode,
          model: selectedModel,
          prompt: useEnhanced ? enhancedPrompt : (prompt || null),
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
      if (!res.ok) { toast.error((await res.json()).error || "生成失败"); setGenerating(false); return; }
      pollTaskStatus((await res.json()).taskId);
    } catch { toast.error("网络错误"); setGenerating(false); }
  };

  const pollTaskStatus = async (taskId: string) => {
    for (let i = 0; i < 120; i++) {
      await new Promise(r => setTimeout(r, 3000));
      try {
        const res = await fetch("/api/ai/task/" + taskId);
        const data = await res.json();
        setTaskStatus(data);
        if (data.status === "completed") { setGenerating(false); toast.success("生成完成"); return; }
        if (data.status === "failed") { setGenerating(false); toast.error(data.error || "生成失败"); return; }
      } catch {}
    }
    setGenerating(false); toast.error("生成超时");
  };

  const m = models.find(x => x.id === selectedModel);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1400px] px-6 py-8">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold mb-1">AI 视频创作</h1>
            <p className="text-sm text-muted-foreground">通过文字或图片创作精彩视频</p>
          </div>
          <Button variant="outline" size="sm" className={`gap-1.5 border-white/10 hover:border-white/20 hover:bg-white/5 ${btnHover}`} asChild>
            <a href="/dashboard/generations"><History className="h-3.5 w-3.5" />我的视频</a>
          </Button>
        </div>

        {template && (
          <div className="flex items-center gap-2 mb-4 px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-sm">
            <Sparkles className="h-4 w-4 text-primary shrink-0" />
            <span>已应用模板：<span className="font-medium">{template.title}</span>，生成时将复用其精品分镜骨架</span>
            <button onClick={() => setTemplate(null)} className="ml-auto text-white/40 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* ============ Left: Configuration ============ */}
          <div className="lg:col-span-3 space-y-5">

            {/* Mode Tabs */}
            <div className="flex gap-0.5 p-1 rounded-xl bg-secondary w-fit">
              <button onClick={() => setMode("text2video")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium ${btnHover}
                  ${mode === "text2video" ? "bg-card text-white shadow-sm" : "text-white/50 hover:text-white/80 hover:bg-white/5"}`}>
                <Type className="h-4 w-4" />文生视频
              </button>
              <button onClick={() => setMode("image2video")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium ${btnHover}
                  ${mode === "image2video" ? "bg-card text-white shadow-sm" : "text-white/50 hover:text-white/80 hover:bg-white/5"}`}>
                <Image className="h-4 w-4" />图生视频
              </button>
            </div>

            {/* AI Model Dropdown */}
            <div>
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider mb-3 block">AI 模型</label>
              <Select value={selectedModel} onValueChange={v => v && setSelectedModel(v)}>
                <SelectTrigger className="h-12 bg-card border-white/5 rounded-xl text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {models.map(x => (
                    <SelectItem key={x.id} value={x.id}>
                      <span className="flex items-center gap-3">
                        <span>{x.name}</span>
                        <span className="text-xs text-white/40">{x.desc}</span>
                        <Badge className="text-[10px] px-1.5 py-0 bg-primary/20 text-primary border-0 ml-auto">{x.credits}积分</Badge>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Video Mode */}
            <div>
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider mb-3 block">视频模式</label>
              <div className="flex gap-2">
                {videoModes.map(x => (
                  <button key={x.id} onClick={() => setVideoMode(x.id)}
                    className={`relative flex-1 p-3 rounded-xl border text-center ${cardHover}
                      ${videoMode === x.id ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20 hover:border-primary/60 hover:bg-primary/10" : "border-white/5 hover:border-white/15 hover:bg-white/[0.03] bg-card"}`}>
                    {x.badge && <span className="absolute -top-1.5 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary text-primary-foreground">{x.badge}</span>}
                    <div className="text-sm font-medium">{x.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{x.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Settings Bar */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-white/5 hover:border-white/10 transition-colors">
              {[{ icon: Clock, value: duration, set: setDuration, items: ["3","5","10","15"], unit: "s" },
                { icon: Grid3X3, value: aspectRatio, set: setAspectRatio, items: ["16:9","9:16","1:1","4:3"], unit: "" },
                { icon: Monitor, value: resolution, set: setResolution, items: ["4K","2K","1080P","720P","480P"], unit: "" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 flex-1">
                  <item.icon className="h-4 w-4 text-white/40 shrink-0" />
                  <Select value={item.value} onValueChange={v => v && item.set(v)}>
                    <SelectTrigger className="h-8 border-0 bg-transparent text-sm w-20 focus:ring-0 hover:text-white transition-colors">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {item.items.map(v => <SelectItem key={v} value={v}>{v}{item.unit}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {i < 2 && <div className="w-px h-5 bg-white/10" />}
                </div>
              ))}
            </div>

            {/* Prompt Area */}
            <div className="bg-card border border-white/5 hover:border-white/10 rounded-xl overflow-hidden transition-colors">
              {mode === "image2video" && (
                <div className="p-4 border-b border-white/5">
                  {images.length > 0 ? (
                    <div className="flex gap-2 flex-wrap">
                      {images.map((img, i) => (
                        <div key={img.preview} className="relative">
                          <img src={img.preview} alt="" className={`h-20 rounded-lg ${img.uploading ? "opacity-50" : ""}`} />
                          {img.uploading && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <Loader2 className="h-5 w-5 animate-spin text-white" />
                            </div>
                          )}
                          <button
                            onClick={() => removeImage(i)}
                            className={`absolute -top-2 -right-2 p-0.5 rounded-full bg-destructive text-white hover:bg-destructive/80 ${btnHover}`}>
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                      <label className={`flex items-center justify-center h-20 w-20 rounded-lg border-2 border-dashed border-white/10 text-white/30 hover:text-white/60 hover:border-white/20 cursor-pointer transition-all ${btnHover}`}>
                        <Upload className="h-5 w-5" />
                        <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                      </label>
                    </div>
                  ) : (
                    <label className={`flex items-center gap-2 text-sm text-white/50 hover:text-white cursor-pointer transition-colors ${btnHover}`}>
                      <Upload className="h-4 w-4" />点击上传商品图（白底、主体居中效果最佳）
                      <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                    </label>
                  )}
                </div>
              )}
              <div className="p-4">
                <div className="relative">
                  <Textarea
                    placeholder="描述你的商品和卖点，如：夏季碎花连衣裙，轻薄透气，收腰显瘦..."
                    value={prompt}
                    onChange={e => {
                      setPrompt(e.target.value);
                      setCharCount(e.target.value.length);
                      // 原文改动后，旧增强脚本失效，避免误用过期脚本
                      if (enhancedPrompt !== null) {
                        setEnhancedPrompt(null);
                        setEnhancedPromptZh(null);
                        setEnhanceSource(null);
                      }
                    }}
                    rows={4} maxLength={2000}
                    className="border-0 bg-transparent resize-none p-0 text-base placeholder:text-white/25 focus-visible:ring-0 min-h-[100px]"
                  />
                  <div className="absolute bottom-0 right-0 text-xs text-white/25">{charCount}/2000</div>
                </div>
                {/* Toolbar */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                  <button onClick={handleEnhance} disabled={enhancing || generating}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${btnHover}
                      ${enhancing
                        ? "bg-primary/20 text-primary cursor-wait"
                        : "text-white/40 hover:text-white hover:bg-white/10"}`}>
                    {enhancing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                    {enhancing ? "AI 编写中…" : "智能增强"}
                  </button>
                  <button onClick={() => {
                    const s = suggestions[Math.floor(Math.random() * suggestions.length)];
                    setPrompt(s.prompt); setCharCount(s.prompt.length);
                  }} className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/40 hover:text-white hover:bg-white/10 ${btnHover}`}>
                    <Dices className="h-3 w-3" />随机灵感
                  </button>
                </div>
              </div>
            </div>

            {/* Enhanced Prompt Preview：下方框 = 真正送入 Seedance 的脚本 */}
            {enhancedPrompt !== null && (
              <div className="bg-card border border-primary/30 rounded-xl overflow-hidden relative">
                {enhancing && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/60 backdrop-blur-sm">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-white/90 font-medium">AI 导演编写分镜中…</p>
                    <p className="text-xs text-white/50">豆包大模型改写英文镜头脚本，通常 5–15 秒</p>
                  </div>
                )}
                <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5 bg-primary/5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-medium">AI 导演分镜脚本：</span>
                  {!enhancing && (
                    <Badge className="text-[10px] px-1.5 py-0 bg-primary/20 text-primary border-0">
                      {enhanceSource === "llm" ? "AI 导演" : enhanceSource === "rules" ? "模板引擎" : "编写中"}
                    </Badge>
                  )}
                  {enhancedPromptZh && (
                    <button
                      onClick={() => setShowZh(!showZh)}
                      className={`text-[10px] px-1.5 py-0.5 rounded transition-colors ${
                        showZh ? "bg-primary/30 text-primary" : "bg-white/10 text-white/50 hover:text-white/80"
                      }`}>
                      {showZh ? "中文预览" : "英文原文"}
                    </button>
                  )}
                  <button
                    disabled={enhancing}
                    onClick={() => { setEnhancedPrompt(null); setEnhancedPromptZh(null); setEnhanceSource(null); }}
                    className="ml-auto text-white/40 hover:text-white text-xs flex items-center gap-1 disabled:opacity-40">
                    <X className="h-3.5 w-3.5" />弃用
                  </button>
                </div>
                <div className="p-4">
                  <Textarea
                    value={showZh && enhancedPromptZh ? enhancedPromptZh : enhancedPrompt}
                    onChange={e => {
                      // 编辑中文不影响英文原文；编辑英文时同步更新
                      if (showZh && enhancedPromptZh) {
                        setEnhancedPromptZh(e.target.value);
                      } else {
                        setEnhancedPrompt(e.target.value);
                      }
                    }}
                    disabled={enhancing}
                    rows={8}
                    placeholder={showZh ? "正在生成中文预览…" : "正在生成英文分镜脚本…"}
                    className="border-0 bg-transparent resize-y p-0 text-sm text-white/80 placeholder:text-white/25 focus-visible:ring-0 min-h-[140px] disabled:opacity-60"
                  />
                  {showZh && enhancedPromptZh && (
                    <p className="text-[10px] text-white/30 mt-1">当前为中文预览（可编辑），实际生成将提交英文原版脚本</p>
                  )}
                </div>
              </div>
            )}

            {/* Suggestion Chips */}
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => { setPrompt(s.prompt); setCharCount(s.prompt.length); }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-white/5 text-xs text-white/60 hover:text-white hover:border-white/20 hover:-translate-y-0.5 hover:shadow-md ${btnHover}`}>
                  <span>{s.icon}</span>
                  <span className="max-w-[120px] truncate">{s.label}</span>
                </button>
              ))}
            </div>

            {/* Generate Button */}
            <div className="space-y-2">
              {enhancedPrompt?.trim() && !enhancing && (
                <p className="text-xs text-primary/80 text-center">将使用 AI 导演英文脚本生成（不再二次改写）</p>
              )}
              <Button size="lg"
                className={`w-full h-14 text-base gap-2 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-semibold shadow-lg shadow-[#6366f1]/20 hover:shadow-xl hover:shadow-[#6366f1]/30 ${btnHover}`}
                onClick={handleGenerate} disabled={generating || enhancing}>
                {generating ? (
                  <><Loader2 className="h-5 w-5 animate-spin" />生成中 {taskStatus?.progress || 0}%</>
                ) : enhancing ? (
                  <><Loader2 className="h-5 w-5 animate-spin" />等待脚本编写完成…</>
                ) : (
                  <><Film className="h-5 w-5" />生成 {duration}秒 视频<span className="ml-2 px-2 py-0.5 rounded-md bg-white/20 text-xs">{m?.credits} 积分</span></>
                )}
              </Button>
            </div>
          </div>

          {/* ============ Right: Preview ============ */}
          <div className="lg:col-span-2">
            <div className="bg-card border border-white/5 rounded-2xl overflow-hidden sticky top-24 hover:border-white/10 transition-colors">
              <div className="aspect-video bg-gradient-to-br from-secondary to-background flex items-center justify-center relative">
                {taskStatus?.status === "completed" && taskStatus.videoUrl ? (
                  <video src={taskStatus.videoUrl} controls className="w-full h-full object-cover" />
                ) : generating ? (
                  <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-3" />
                    <p className="text-sm text-white/50">{taskStatus?.progress || 0}%</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 border border-white/5 mx-auto mb-3 hover:bg-white/10 hover:border-white/10 ${btnHover}`}>
                      <Play className="h-7 w-7 text-white/30 fill-white/30 ml-1" />
                    </div>
                    <p className="text-sm text-white/30">视频预览</p>
                  </div>
                )}
              </div>
              <div className="p-5 border-t border-white/5">
                <div className="grid grid-cols-2 gap-y-3 text-sm">
                  <div><span className="text-white/40">模型</span><p className="font-medium mt-0.5">{m?.name || "-"}</p></div>
                  <div><span className="text-white/40">类型</span><p className="font-medium mt-0.5">{mode === "text2video" ? "文生视频" : "图生视频"}</p></div>
                  <div><span className="text-white/40">时长</span><p className="font-medium mt-0.5">{duration}s</p></div>
                  <div><span className="text-white/40">比例</span><p className="font-medium mt-0.5">{aspectRatio}</p></div>
                  <div><span className="text-white/40">分辨率</span><p className="font-medium mt-0.5">{resolution}</p></div>
                  <div><span className="text-white/40">积分</span><p className="font-medium mt-0.5 text-primary">{m?.credits || "-"}</p></div>
                </div>
              </div>
            </div>

            {/* My Videos */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-white/50 uppercase tracking-wider">我的视频</h3>
                <a href="/dashboard/generations" className="text-xs text-primary hover:underline">查看全部</a>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1,2,3].map(i => (
                  <div key={i} className={`aspect-video rounded-lg bg-secondary flex items-center justify-center group cursor-pointer hover:ring-1 hover:ring-white/20 hover:bg-white/5 ${btnHover}`}>
                    <Play className="h-5 w-5 text-white/20 group-hover:text-white/40 transition-colors ml-0.5" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
