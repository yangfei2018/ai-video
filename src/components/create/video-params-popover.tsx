"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, Sparkles, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const DURATIONS = ["5", "10", "15"];
const RESOLUTIONS = ["480P", "720P", "1080P", "4K"];
const RATIOS = [
  { id: "9:16", hint: "竖屏", frame: "h-6 w-3.5" },
  { id: "16:9", hint: "横屏", frame: "h-3.5 w-6" },
  { id: "1:1", hint: "方形", frame: "h-5 w-5" },
  { id: "4:3", hint: "经典", frame: "h-4.5 w-5.5" },
];

export interface CreateActionBarProps {
  duration: string;
  resolution: string;
  aspectRatio: string;
  credits?: number;
  disabled?: boolean;
  loadingLabel?: string | null;
  onDurationChange: (v: string) => void;
  onResolutionChange: (v: string) => void;
  onAspectRatioChange: (v: string) => void;
  onGenerate: () => void;
}

/**
 * 上下结构底栏（避免左右互抢宽度）：
 * 上行 = 成片参数；下行 = 生成 CTA。
 */
export function CreateActionBar({
  duration,
  resolution,
  aspectRatio,
  credits,
  disabled,
  loadingLabel,
  onDurationChange,
  onResolutionChange,
  onAspectRatioChange,
  onGenerate,
}: CreateActionBarProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    clearClose();
    closeTimer.current = setTimeout(() => setOpen(false), 200);
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="flex flex-col gap-2.5">
      <div
        ref={wrapRef}
        className="relative"
        onMouseEnter={() => {
          clearClose();
          setOpen(true);
        }}
        onMouseLeave={scheduleClose}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          disabled={!!loadingLabel}
          className={cn(
            "flex h-12 w-full items-center gap-3 rounded-xl border px-4 text-left transition-all",
            open
              ? "border-indigo-400/40 bg-indigo-500/15"
              : "border-white/10 bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.07]",
            loadingLabel && "opacity-60"
          )}
          aria-expanded={open}
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-indigo-300" />
          <span className="text-xs text-white/45">成片参数</span>
          <span className="flex flex-1 items-center justify-center gap-2.5 text-sm font-semibold text-white">
            <span className="tabular-nums">{duration}s</span>
            <span className="text-white/25">·</span>
            <span>{resolution}</span>
            <span className="text-white/25">·</span>
            <span>{aspectRatio}</span>
          </span>
          <ChevronUp
            className={cn(
              "h-4 w-4 shrink-0 text-white/40 transition-transform",
              open ? "text-indigo-300" : "rotate-180"
            )}
          />
        </button>

        {open && (
          <div
            className="absolute bottom-[calc(100%+10px)] left-0 right-0 z-50 rounded-2xl border border-white/10 bg-[#14151a] p-4 shadow-2xl shadow-black/60"
            onMouseEnter={clearClose}
            onMouseLeave={scheduleClose}
          >
            <section className="mb-4">
              <p className="mb-2 text-[11px] font-medium text-white/45">时长</p>
              <div className="grid grid-cols-3 gap-1.5">
                {DURATIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onDurationChange(opt)}
                    className={cn(
                      "rounded-lg py-2.5 text-sm font-semibold transition-all",
                      duration === opt
                        ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/30"
                        : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {opt}s
                  </button>
                ))}
              </div>
            </section>

            <section className="mb-4">
              <p className="mb-2 text-[11px] font-medium text-white/45">分辨率</p>
              <div className="grid grid-cols-4 gap-1.5">
                {RESOLUTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onResolutionChange(opt)}
                    className={cn(
                      "rounded-lg py-2.5 text-xs font-semibold transition-all",
                      resolution === opt
                        ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/30"
                        : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <p className="mb-2 text-[11px] font-medium text-white/45">比例</p>
              <div className="grid grid-cols-4 gap-1.5">
                {RATIOS.map((r) => {
                  const active = aspectRatio === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onAspectRatioChange(r.id)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-lg px-1 py-2.5 transition-all",
                        active
                          ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/30"
                          : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <span
                        className={cn(
                          "rounded-[2px] border-2",
                          active ? "border-white/85" : "border-white/35",
                          r.frame
                        )}
                      />
                      <span className="text-[11px] font-semibold leading-none">{r.id}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onGenerate}
        disabled={disabled}
        className={cn(
          "flex h-12 w-full items-center justify-center gap-2 rounded-xl px-4 font-semibold text-white transition-all",
          "bg-gradient-to-r from-[#6366f1] to-[#a855f7]",
          "shadow-lg shadow-indigo-500/25 hover:brightness-110",
          "active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50"
        )}
      >
        {loadingLabel ? (
          <>
            <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            <span className="text-sm">{loadingLabel}</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4 fill-white/20" />
            <span className="text-sm">生成视频</span>
            {typeof credits === "number" && (
              <span className="rounded-md bg-black/25 px-2 py-0.5 text-xs font-medium tabular-nums">
                {credits} 积分
              </span>
            )}
          </>
        )}
      </button>
    </div>
  );
}

export function VideoParamsBar(
  props: Omit<CreateActionBarProps, "onGenerate" | "credits" | "disabled" | "loadingLabel"> & {
    onGenerate?: () => void;
  }
) {
  return <CreateActionBar {...props} onGenerate={props.onGenerate || (() => {})} />;
}

export const VideoParamsPopover = VideoParamsBar;
