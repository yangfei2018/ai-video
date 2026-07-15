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

const chipTrigger =
  "h-9 rounded-lg border-white/10 bg-white/[0.04] text-sm hover:bg-white/[0.07]";

export interface ImageToolbarProps {
  sizeTier: string;
  aspectRatio: string;
  n: number;
  credits?: number;
  disabled?: boolean;
  loading?: boolean;
  onSizeTierChange: (v: string) => void;
  onAspectRatioChange: (v: string) => void;
  onNChange: (v: number) => void;
  onGenerate: () => void;
}

/** 底栏：参数 chip + 生成；模型选择放在主内容区 ModelPicker */
export function ImageToolbar({
  sizeTier,
  aspectRatio,
  n,
  credits,
  disabled,
  loading,
  onSizeTierChange,
  onAspectRatioChange,
  onNChange,
  onGenerate,
}: ImageToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={sizeTier} onValueChange={(v) => v && onSizeTierChange(v)}>
        <SelectTrigger size="sm" className={cn(chipTrigger, "w-[72px]")}>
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
        <SelectTrigger size="sm" className={cn(chipTrigger, "w-[84px]")}>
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
        <SelectTrigger size="sm" className={cn(chipTrigger, "w-[72px]")}>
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

export const ImageActionBar = ImageToolbar;
