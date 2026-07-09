"use client";

import { useState } from "react";
import { Sparkles, Upload, Image, Type, Play, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

const models = [
  { id: "seedance", name: "Seedance 2.0", provider: "字节跳动", type: "视频", credits: 10, desc: "旗舰级视频生成" },
  { id: "kling", name: "可灵", provider: "快手", type: "视频", credits: 8, desc: "支持长视频" },
  { id: "jimeng", name: "即梦", provider: "字节跳动", type: "图像+视频", credits: 5, desc: "图像视频全覆盖" },
  { id: "tongyi", name: "通义万相", provider: "阿里云", type: "图像+视频", credits: 3, desc: "性价比之选" },
];
const ratios = ["16:9", "9:16", "1:1", "4:3"];
const durations = [3, 5, 10, 15];

export default function CreatePage() {
  const [mode, setMode] = useState("text2video");
  const [prompt, setPrompt] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("seedance");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [duration, setDuration] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [taskStatus, setTaskStatus] = useState<any>(null);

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
        body: JSON.stringify({ type: mode, model: selectedModel, prompt: prompt || null, imageUrl: imagePreview, duration, aspectRatio }),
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
    <div className="min-h-screen bg-background"><div className="container mx-auto px-4 py-8 max-w-5xl">
      <Badge variant="secondary" className="mb-3 gap-1.5"><Sparkles className="h-3 w-3" />创作中心</Badge>
      <h1 className="text-3xl font-bold mb-2">AI 视频创作</h1>
      <p className="text-muted-foreground mb-8">选择模式 → 选择模型 → 上传素材 → 一键生成</p>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card border rounded-xl p-6">
            <Tabs value={mode} onValueChange={setMode}>
              <TabsList className="w-full">
                <TabsTrigger value="text2video" className="flex-1 gap-2"><Type className="h-4 w-4" />文生视频</TabsTrigger>
                <TabsTrigger value="image2video" className="flex-1 gap-2"><Image className="h-4 w-4" />图生视频</TabsTrigger>
              </TabsList>
              <TabsContent value="text2video" className="mt-4">
                <Textarea placeholder="描述你想要的视频内容..." rows={4} value={prompt} onChange={e => setPrompt(e.target.value)} />
              </TabsContent>
              <TabsContent value="image2video" className="mt-4">
                <div className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer">
                  {imagePreview ? (
                    <div className="relative"><img src={imagePreview} alt="" className="max-h-48 mx-auto rounded-lg" /><button onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute top-2 right-2 p-1 rounded-full bg-destructive text-destructive-foreground"><XCircle className="h-4 w-4" /></button></div>
                  ) : <><Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" /><p className="text-sm text-muted-foreground">点击上传商品图片</p></>}
                  <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" id="img-upload" />
                  {!imagePreview && <Button variant="outline" size="sm" className="mt-2" asChild><label htmlFor="img-upload">选择图片</label></Button>}
                </div>
                <Input className="mt-3" placeholder="可选：补充动作描述" value={prompt} onChange={e => setPrompt(e.target.value)} />
              </TabsContent>
            </Tabs>
          </div>

          <div className="bg-card border rounded-xl p-6">
            <label className="text-sm font-medium mb-3 block">选择 AI 模型</label>
            <div className="grid grid-cols-2 gap-3">
              {models.map(x => (
                <button key={x.id} onClick={() => setSelectedModel(x.id)} className={`text-left p-4 rounded-xl border transition-all ${selectedModel === x.id ? "border-primary ring-2 ring-primary/20 bg-accent" : "border-border"}`}>
                  <div className="flex items-center justify-between mb-1"><span className="font-medium text-sm">{x.name}</span><Badge variant="secondary" className="text-xs">{x.credits}积分</Badge></div>
                  <p className="text-xs text-muted-foreground">{x.provider} | {x.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-card border rounded-xl p-6">
            <label className="text-sm font-medium mb-3 block">视频参数</label>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="text-xs text-muted-foreground mb-1.5 block">画面比例</label>
                <Select value={aspectRatio} onValueChange={v => v && setAspectRatio(v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ratios.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
              <div><label className="text-xs text-muted-foreground mb-1.5 block">时长（秒）</label>
                <Select value={String(duration)} onValueChange={v => v && setDuration(Number(v))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{durations.map(d => <SelectItem key={d} value={String(d)}>{d}s</SelectItem>)}</SelectContent></Select></div>
            </div>
          </div>

          <Button size="lg" className="w-full h-12 text-base gap-2" onClick={handleGenerate} disabled={generating}>
            {generating ? <><Loader2 className="h-4 w-4 animate-spin" />生成中 {taskStatus?.progress || 0}%</> : <><Play className="h-4 w-4" />开始生成 · {m?.credits} 积分</>}
          </Button>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-card border rounded-xl p-6 sticky top-20">
            <h3 className="font-medium text-sm mb-4">生成预览</h3>
            <div className="aspect-[9/16] bg-gradient-to-br from-secondary to-accent rounded-lg flex items-center justify-center mb-4 overflow-hidden">
              {taskStatus?.status === "completed" && taskStatus.videoUrl ? (
                <video src={taskStatus.videoUrl} controls className="w-full h-full object-cover" />
              ) : generating ? (
                <div className="text-center"><Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-2" /><p className="text-sm text-muted-foreground">{taskStatus?.progress || 0}%</p></div>
              ) : (
                <div className="text-center text-muted-foreground"><Play className="h-8 w-8 mx-auto mb-2 opacity-30" /><p className="text-sm">视频将在这里显示</p></div>
              )}
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">模型</span><span>{m?.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">类型</span><span>{mode === "text2video" ? "文生视频" : "图生视频"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">比例</span><span>{aspectRatio}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">时长</span><span>{duration}s</span></div>
              <div className="flex justify-between font-medium pt-2 border-t"><span>消耗积分</span><span className="text-primary">{m?.credits}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div></div>
  );
}
