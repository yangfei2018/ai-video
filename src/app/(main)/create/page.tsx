"use client";

import { useState } from "react";
import { Sparkles, Upload, Image, Type, Play, Loader2, XCircle, Clock, Grid3X3, Monitor, Wand2, Dices, Zap, Film, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const models = [
  { id: "seedance", name: "Seedance 2.0", icon: "🎬", desc: "顶级视觉质量，电影级画面", credits: 10 },
  { id: "kling", name: "可灵", icon: "🎥", desc: "高质量视频生成，支持长视频", credits: 8 },
  { id: "jimeng", name: "即梦", icon: "✨", desc: "图像视频全覆盖，字节生态", credits: 5 },
  { id: "tongyi", name: "通义万相", icon: "🌊", desc: "极致性价比，适合批量生成", credits: 3 },
];

const videoModes = [
  { id: "standard", label: "标准模式", desc: "速度与质量均衡" },
  { id: "pro", label: "专业模式", desc: "最高画质输出", badge: "PRO" },
  { id: "fast", label: "极速模式", desc: "快速预览出片", badge: "" },
];

const suggestions = [
  { label: "超现实主义", prompt: "超现实主义风格，大象在天空中飞翔，梦幻氛围，柔和光线，电影质感", icon: "🦄" },
  { label: "城市延时", prompt: "延时摄影，城市夜景天际线，车流灯光流动，电影级画面", icon: "🌃" },
  { label: "中国风剪纸", prompt: "剪纸艺术风格，中国传统节日，红灯笼，传统建筑，喜庆氛围", icon: "🏮" },
  { label: "竞速大片", prompt: "电影质感，保时捷911山间飞驰，无人机航拍，金色日落时分", icon: "🏎️" },
  { label: "森林精灵", prompt: "鲜艳色彩，可爱小生物探索魔法森林，皮克斯动画风格，4K高清", icon: "🐾" },
];

export default function CreatePage() {
  const [mode, setMode] = useState("text2video");
  const [prompt, setPrompt] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("seedance");
  const [videoMode, setVideoMode] = useState("standard");
  const [duration, setDuration] = useState("5");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [resolution, setResolution] = useState("1080P");
  const [generating, setGenerating] = useState(false);
  const [taskStatus, setTaskStatus] = useState<any>(null);
  const [charCount, setCharCount] = useState(0);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
  };

  const handleGenerate = async () => {
    if (mode === "text2video" && !prompt.trim()) { toast.error("请输入视频描述"); return; }
    if (mode === "image2video" && !imageFile) { toast.error("请上传素材图片"); return; }
    setGenerating(true); setTaskStatus({ status: "pending", progress: 0 });
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: mode, model: selectedModel, prompt: prompt || null, imageUrl: imagePreview, duration: parseInt(duration), aspectRatio }),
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
          <Button variant="outline" size="sm" className="gap-1.5 border-white/10 text-white/70" asChild>
            <a href="/dashboard/generations"><History className="h-3.5 w-3.5" />我的视频</a>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* ============ Left: Configuration ============ */}
          <div className="lg:col-span-3 space-y-5">

            {/* Mode Tabs */}
            <div className="flex gap-0.5 p-1 rounded-xl bg-secondary w-fit">
              <button
                onClick={() => setMode("text2video")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all active:scale-[0.96] ${mode === "text2video" ? "bg-card text-white shadow-sm" : "text-white/50 hover:text-white/80"}`}
              >
                <Type className="h-4 w-4" />文生视频
              </button>
              <button
                onClick={() => setMode("image2video")}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all active:scale-[0.96] ${mode === "image2video" ? "bg-card text-white shadow-sm" : "text-white/50 hover:text-white/80"}`}
              >
                <Image className="h-4 w-4" />图生视频
              </button>
            </div>

            {/* AI 模型 Cards */}
            <div>
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider mb-3 block">AI 模型</label>
              <div className="grid grid-cols-2 gap-2">
                {models.map(x => (
                  <button
                    key={x.id}
                    onClick={() => setSelectedModel(x.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all active:scale-[0.97] ${selectedModel === x.id ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20" : "border-white/5 hover:border-white/10 bg-card"}`}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-lg">{x.icon}</div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><span className="text-sm font-medium">{x.name}</span><Badge className="text-[10px] px-1.5 py-0 bg-primary/20 text-primary border-0">{x.credits}</Badge></div>
                      <p className="text-xs text-muted-foreground truncate">{x.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 视频模式 */}
            <div>
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider mb-3 block">视频模式</label>
              <div className="flex gap-2">
                {videoModes.map(x => (
                  <button
                    key={x.id}
                    onClick={() => setVideoMode(x.id)}
                    className={`relative flex-1 p-3 rounded-xl border text-center transition-all active:scale-[0.97] ${videoMode === x.id ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20" : "border-white/5 hover:border-white/10 bg-card"}`}
                  >
                    {x.badge && <span className="absolute -top-1.5 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-primary text-primary-foreground">{x.badge}</span>}
                    <div className="text-sm font-medium">{x.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">{x.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Settings Bar */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-white/5">
              <div className="flex items-center gap-2 flex-1">
                <Clock className="h-4 w-4 text-white/40 shrink-0" />
                <Select value={duration} onValueChange={v => v && setDuration(v)}>
                  <SelectTrigger className="h-8 border-0 bg-transparent text-sm w-20 focus:ring-0"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["3","5","10","15"].map(d => <SelectItem key={d} value={d}>{d}s</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="flex items-center gap-2 flex-1">
                <Grid3X3 className="h-4 w-4 text-white/40 shrink-0" />
                <Select value={aspectRatio} onValueChange={v => v && setAspectRatio(v)}>
                  <SelectTrigger className="h-8 border-0 bg-transparent text-sm w-20 focus:ring-0"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["16:9","9:16","1:1","4:3"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="flex items-center gap-2 flex-1">
                <Monitor className="h-4 w-4 text-white/40 shrink-0" />
                <Select value={resolution} onValueChange={v => v && setResolution(v)}>
                  <SelectTrigger className="h-8 border-0 bg-transparent text-sm w-20 focus:ring-0"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["720P","1080P","2K"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Prompt Area */}
            <div className="bg-card border border-white/5 rounded-xl overflow-hidden">
              {mode === "image2video" && (
                <div className="p-4 border-b border-white/5">
                  {imagePreview ? (
                    <div className="relative inline-block">
                      <img src={imagePreview} alt="" className="h-20 rounded-lg" />
                      <button onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute -top-2 -right-2 p-0.5 rounded-full bg-destructive text-white"><XCircle className="h-3.5 w-3.5" /></button>
                    </div>
                  ) : (
                    <label className="flex items-center gap-2 text-sm text-white/50 hover:text-white cursor-pointer transition-colors">
                      <Upload className="h-4 w-4" />点击上传图片
                      <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                    </label>
                  )}
                </div>
              )}
              <div className="p-4">
                <div className="relative">
                  <Textarea
                    placeholder="描述你想要的视频内容..."
                    value={prompt}
                    onChange={e => { setPrompt(e.target.value); setCharCount(e.target.value.length); }}
                    rows={4}
                    maxLength={2000}
                    className="border-0 bg-transparent resize-none p-0 text-base placeholder:text-white/25 focus-visible:ring-0 min-h-[100px]"
                  />
                  <div className="absolute bottom-0 right-0 text-xs text-white/25">{charCount}/2000</div>
                </div>
                {/* Toolbar */}
                <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5">
                  <button className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/40 hover:text-white hover:bg-white/5 transition-all active:scale-95">
                    <Wand2 className="h-3 w-3" />智能生成
                  </button>
                  <button onClick={() => {
                    const s = suggestions[Math.floor(Math.random() * suggestions.length)];
                    setPrompt(s.prompt); setCharCount(s.prompt.length);
                  }} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/40 hover:text-white hover:bg-white/5 transition-all active:scale-95">
                    <Dices className="h-3 w-3" />随机灵感
                  </button>
                </div>
              </div>
            </div>

            {/* Suggestion Chips */}
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => { setPrompt(s.prompt); setCharCount(s.prompt.length); }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-white/5 text-xs text-white/60 hover:text-white hover:border-white/10 transition-all active:scale-95 hover:-translate-y-0.5"
                >
                  <span>{s.icon}</span>
                  <span className="max-w-[120px] truncate">{s.label}</span>
                </button>
              ))}
            </div>

            {/* Generate Button */}
            <Button
              size="lg"
              className="w-full h-14 text-base gap-2 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white font-semibold shadow-lg shadow-[#6366f1]/20 active:scale-[0.98] transition-transform"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? (
                <><Loader2 className="h-5 w-5 animate-spin" />生成中 {taskStatus?.progress || 0}%</>
              ) : (
                <><Film className="h-5 w-5" />生成 {duration}秒 视频<span className="ml-2 px-2 py-0.5 rounded-md bg-white/20 text-xs">{m?.credits} 积分</span></>
              )}
            </Button>
          </div>

          {/* ============ Right: Preview ============ */}
          <div className="lg:col-span-2">
            <div className="bg-card border border-white/5 rounded-2xl overflow-hidden sticky top-24">
              {/* Video Preview */}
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
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 border border-white/5 mx-auto mb-3">
                      <Play className="h-7 w-7 text-white/30 fill-white/30 ml-1" />
                    </div>
                    <p className="text-sm text-white/30">视频预览</p>
                  </div>
                )}
              </div>

              {/* Info */}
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
                  <div key={i} className="aspect-video rounded-lg bg-secondary flex items-center justify-center group cursor-pointer hover:ring-1 hover:ring-white/10 transition-all">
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
