"use client";

import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, RectangleVertical, RectangleHorizontal, Square } from "lucide-react";
import { cn } from "@/lib/utils";

const DURATIONS = ["5", "10", "15"];
const RESOLUTIONS = ["480P", "720P", "1080P"];

const RATIOS = [
  { id: "16:9", icon: RectangleHorizontal, w: "w-5", h: "h-3" },
  { id: "9:16", icon: RectangleVertical, w: "w-3", h: "h-5" },
  { id: "1:1", icon: Square, w: "w-4", h: "h-4" },
  { id: "4:3", icon: RectangleHorizontal, w: "w-4", h: "h-3" },
];

function SegmentedRow({
  options,
  value,
  onChange,
  label,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-secondary/80 p-1">
        {options.map((opt) => {
          const active = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onChange(opt)}
              className={cn(
                "min-w-[52px] px-3 py-1.5 text-xs font-medium rounded-md transition-all",
                active ? "bg-card text-foreground shadow-sm ring-1 ring-primary/30" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
              )}
            >
              {label === "时长" ? `${opt}s` : opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface VideoParamsPopoverProps {
  duration: string;
  resolution: string;
  aspectRatio: string;
  onDurationChange: (v: string) => void;
  onResolutionChange: (v: string) => void;
  onAspectRatioChange: (v: string) => void;
}

/** wocreate 风格：摘要 pill + 悬停/点击弹出参数面板 */
export function VideoParamsPopover({
  duration,
  resolution,
  aspectRatio,
  onDurationChange,
  onResolutionChange,
  onAspectRatioChange,
}: VideoParamsPopoverProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    clearCloseTimer();
    closeTimer.current = setTimeout(() => setOpen(false), 200);
  };

  const handleEnter = () => {
    clearCloseTimer();
    setOpen(true);
  };

  // 点击外部关闭（移动端点选后）
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className="relative shrink-0"
      onMouseEnter={handleEnter}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-2 h-11 px-3 rounded-xl border text-xs font-medium transition-colors",
          open
            ? "border-primary/40 bg-primary/10 text-foreground"
            : "border-white/10 bg-card text-muted-foreground hover:text-foreground hover:border-white/20"
        )}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
        <span className="tabular-nums">{duration}s</span>
        <span className="text-white/20">|</span>
        <span>{resolution}</span>
        <span className="text-white/20">|</span>
        <span>{aspectRatio}</span>
      </button>

      {open && (
        <div
          className="absolute bottom-full left-0 mb-2 z-50 w-[min(100vw-2rem,320px)] rounded-xl border border-white/10 bg-[#1a1b1f] shadow-2xl p-4 space-y-4 animate-in fade-in-0 zoom-in-95 duration-150"
          onMouseEnter={handleEnter}
          onMouseLeave={scheduleClose}
        >
          <SegmentedRow label="时长" options={DURATIONS} value={duration} onChange={onDurationChange} />
          <div className="h-px bg-white/5" />
          <SegmentedRow label="分辨率" options={RESOLUTIONS} value={resolution} onChange={onResolutionChange} />
          <div className="h-px bg-white/5" />
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">比例</p>
            <div className="grid grid-cols-4 gap-2">
              {RATIOS.map((r) => {
                const active = aspectRatio === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onAspectRatioChange(r.id)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 py-2 rounded-lg border text-[10px] transition-all",
                      active
                        ? "border-primary/50 bg-primary/10 text-foreground"
                        : "border-white/8 text-muted-foreground hover:border-white/20 hover:text-foreground"
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-sm border-2",
                        active ? "border-primary" : "border-white/30",
                        r.w,
                        r.h
                      )}
                    />
                    {r.id}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
