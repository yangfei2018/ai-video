"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_TIERS = ["1K", "2K", "4K"] as const;
const COUNTS = ["1", "2", "3", "4"] as const;
const RATIOS = [
  { id: "9:16", label: "9:16" },
  { id: "16:9", label: "16:9" },
  { id: "1:1", label: "1:1" },
  { id: "3:4", label: "3:4" },
];

export interface ImageToolbarProps {
  model: string;
  models: Array<{ id: string; name: string; credits: number; desc?: string }>;
  sizeTier: string;
  aspectRatio: string;
  n: number;
  credits?: number;
  disabled?: boolean;
  loading?: boolean;
  onModelChange: (v: string) => void;
  onSizeTierChange: (v: string) => void;
  onAspectRatioChange: (v: string) => void;
  onNChange: (v: number) => void;
  onGenerate: () => void;
}

/** wocreate 风格底栏：模型下拉 + 紧凑参数 chip + 主 CTA */
export function ImageToolbar({
  model,
  models,
  sizeTier,
  aspectRatio,
  n,
  credits,
  disabled,
  loading,
  onModelChange,
  onSizeTierChange,
  onAspectRatioChange,
  onNChange,
  onGenerate,
}: ImageToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={model} onValueChange={(v) => v && onModelChange(v)}>
        <SelectTrigger
          size="sm"
          className="h-9 min-w-[148px] rounded-lg border-white/10 bg-white/[0.04] text-sm hover:bg-white/[0.07]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="start" className="min-w-[200px]">
          {models.map((m) => (
            <SelectItem key={m.id} value={m.id}>
              {m.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={sizeTier} onValueChange={(v) => v && onSizeTierChange(v)}>
        <SelectTrigger
          size="sm"
          className="h-9 w-[72px] rounded-lg border-white/10 bg-white/[0.04] text-sm hover:bg-white/[0.07]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SIZE_TIERS.map((s) => (
            <SelectItem key={s} value={s}>
              {s}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={aspectRatio} onValueChange={(v) => v && onAspectRatioChange(v)}>
        <SelectTrigger
          size="sm"
          className="h-9 w-[84px] rounded-lg border-white/10 bg-white/[0.04] text-sm hover:bg-white/[0.07]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RATIOS.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={String(n)} onValueChange={(v) => v && onNChange(Number(v))}>
        <SelectTrigger
          size="sm"
          className="h-9 w-[72px] rounded-lg border-white/10 bg-white/[0.04] text-sm hover:bg-white/[0.07]"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {COUNTS.map((c) => (
            <SelectItem key={c} value={c}>
              {c} 条
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <button
        type="button"
        onClick={onGenerate}
        disabled={disabled || loading}
        className={cn(
          "ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white",
          "bg-gradient-to-r from-[#6366f1] to-[#a855f7]",
          "shadow-md shadow-indigo-500/20 transition hover:brightness-110",
          "disabled:pointer-events-none disabled:opacity-45"
        )}
      >
        {loading ? (
          <>
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            生成中
          </>
        ) : (
          <>
            <Sparkles className="h-3.5 w-3.5" />
            生成
            {typeof credits === "number" && (
              <span className="rounded bg-black/25 px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
                {credits}
              </span>
            )}
          </>
        )}
      </button>
    </div>
  );
}

/** @deprecated 兼容旧名 */
export const ImageActionBar = ImageToolbar;
