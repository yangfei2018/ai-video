"use client";

import { useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { EcommerceCategory, EcommerceHookType } from "@/lib/ai/ecommerce-director";
import { BOUTIQUE_TEMPLATES, type BoutiqueTemplate } from "@/lib/ecommerce-templates";

const CATEGORIES: { id: EcommerceCategory; label: string }[] = [
  { id: "beauty", label: "美妆个护" },
  { id: "fashion", label: "服饰穿搭" },
  { id: "electronics", label: "3C 数码" },
  { id: "food", label: "食品保健" },
  { id: "home", label: "居家日用" },
  { id: "jewelry", label: "饰品配件" },
  { id: "other", label: "其他" },
];

const HOOKS: { id: EcommerceHookType; label: string }[] = [
  { id: "demo", label: "产品演示" },
  { id: "pain", label: "痛点反转" },
  { id: "visual", label: "视觉冲击" },
  { id: "ugc", label: "真实种草" },
  { id: "before_after", label: "前后对比" },
];

export interface EcommerceWizardResult {
  prompt: string;
  source: string;
  templateId?: string;
  defaults?: {
    model: string;
    duration: number;
    resolution: string;
    aspectRatio: string;
  };
}

interface EcommerceWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasImage: boolean;
  aspectRatio: string;
  duration: number;
  onApply: (result: EcommerceWizardResult) => void;
}

export function EcommerceWizard({
  open,
  onOpenChange,
  hasImage,
  aspectRatio,
  duration,
  onApply,
}: EcommerceWizardProps) {
  const [productName, setProductName] = useState("");
  const [point1, setPoint1] = useState("");
  const [point2, setPoint2] = useState("");
  const [point3, setPoint3] = useState("");
  const [category, setCategory] = useState<EcommerceCategory>("other");
  const [hookType, setHookType] = useState<EcommerceHookType>("demo");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTemplates = useMemo(() => {
    if (category === "other") return BOUTIQUE_TEMPLATES;
    return BOUTIQUE_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  const selectTemplate = (t: BoutiqueTemplate) => {
    setTemplateId(t.id);
    setCategory(t.category);
    setHookType(t.hookType);
  };

  const submit = async () => {
    const name = productName.trim();
    if (!name) {
      setError("请填写商品名称");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/enhance-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "wizard",
          productName: name,
          sellingPoints: [point1, point2, point3].map((p) => p.trim()).filter(Boolean),
          category,
          hookType,
          hasImage,
          aspectRatio,
          duration,
          templateId: templateId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "生成失败");
        return;
      }
      onApply({
        prompt: String(data.enhanced || ""),
        source: data.source || "rules",
        templateId: data.templateId,
        defaults: data.defaults,
      });
      onOpenChange(false);
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto border-[#272a2d] bg-[#141516] text-[#edeef0]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--brand-active)]" />
            电商向导
          </DialogTitle>
          <DialogDescription className="text-[#b0b4ba]">
            填写品名与最多 3 个卖点，自动生成一条导演稿并写入输入框；生成时仍按原文直投。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="mb-1.5 block text-xs text-[#b0b4ba]">商品名称</label>
            <Input
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="例如：玻尿酸补水精华液"
              className="border-[#272a2d] bg-[#0c0c0e] text-[#edeef0]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#b0b4ba]">核心卖点（最多 3 条）</label>
            <div className="space-y-2">
              {[point1, point2, point3].map((v, i) => (
                <Textarea
                  key={i}
                  value={v}
                  onChange={(e) => {
                    const setters = [setPoint1, setPoint2, setPoint3];
                    setters[i](e.target.value);
                  }}
                  placeholder={`卖点 ${i + 1}`}
                  rows={1}
                  className="min-h-[40px] resize-none border-[#272a2d] bg-[#0c0c0e] text-sm text-[#edeef0]"
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#b0b4ba]">品类</label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategory(c.id);
                    setTemplateId(null);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs transition",
                    category === c.id
                      ? "bg-[#313436] text-white ring-1 ring-white/15"
                      : "bg-white/5 text-white/50 hover:bg-white/10"
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#b0b4ba]">钩子类型</label>
            <div className="flex flex-wrap gap-1.5">
              {HOOKS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setHookType(h.id);
                    setTemplateId(null);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs transition",
                    hookType === h.id && !templateId
                      ? "bg-[#313436] text-white ring-1 ring-white/15"
                      : "bg-white/5 text-white/50 hover:bg-white/10"
                  )}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs text-[#b0b4ba]">精品模板（可选）</label>
              {templateId && (
                <button
                  type="button"
                  className="text-[11px] text-[#b0b4ba] hover:text-white"
                  onClick={() => setTemplateId(null)}
                >
                  清除模板，用通用结构
                </button>
              )}
            </div>
            <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {filteredTemplates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTemplate(t)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left transition",
                    templateId === t.id
                      ? "border-[var(--brand-g1)]/50 bg-[var(--brand-g1)]/10"
                      : "border-[#272a2d] bg-[#0c0c0e] hover:border-white/20"
                  )}
                >
                  <p className="text-xs font-medium text-[#edeef0]">{t.title}</p>
                  <p className="mt-0.5 text-[10px] text-[#b0b4ba] line-clamp-2">{t.description}</p>
                </button>
              ))}
            </div>
          </div>

          {!hasImage && (
            <p className="text-[11px] leading-relaxed text-amber-200/80">
              建议先切到「图生视频」并上传商品白底主图作为图片1，锁形效果更好。
            </p>
          )}
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-[#b0b4ba]"
          >
            取消
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={loading}
            className="bg-[var(--brand-g1)] text-black hover:bg-[var(--brand-active)]"
          >
            {loading ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                生成中…
              </>
            ) : (
              "写入导演稿"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
