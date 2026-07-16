"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Gem, SlidersHorizontal } from "lucide-react";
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

/** 与图片底栏同构：参数 pill + 霓虹绿积分按钮 */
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

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="flex items-center justify-between gap-4">
      <div ref={wrapRef} className="relative min-w-0">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          disabled={!!loadingLabel}
          className={cn(
            "inline-flex h-8 max-w-full items-center gap-2 rounded-full bg-[#212225] px-3 text-xs text-[#edeef0] transition hover:bg-[#272a2d]",
            open && "bg-[#272a2d]",
            loadingLabel && "opacity-60"
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#b0b4ba]" />
          <span className="tabular-nums">{duration}s</span>
          <span className="h-3 w-px bg-white/15" />
          <span>{resolution}</span>
          <span className="h-3 w-px bg-white/15" />
          <span>{aspectRatio}</span>
          <ChevronDown className={cn("h-3 w-3 text-[#b0b4ba] transition", open && "rotate-180")} />
        </button>

        {open && (
          <div className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-[320px] rounded-2xl border border-[#272a2d] bg-[#141516] p-4 shadow-2xl shadow-black/60">
            <section className="mb-4">
              <p className="mb-2 text-[11px] font-medium text-[#b0b4ba]">时长</p>
              <div className="grid grid-cols-3 gap-1.5">
                {DURATIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onDurationChange(opt)}
                    className={cn(
                      "rounded-lg py-2.5 text-sm font-semibold transition",
                      duration === opt
                        ? "bg-[#313436] text-white ring-1 ring-white/15"
                        : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {opt}s
                  </button>
                ))}
              </div>
            </section>
            <section className="mb-4">
              <p className="mb-2 text-[11px] font-medium text-[#b0b4ba]">分辨率</p>
              <div className="grid grid-cols-4 gap-1.5">
                {RESOLUTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onResolutionChange(opt)}
                    className={cn(
                      "rounded-lg py-2.5 text-xs font-semibold transition",
                      resolution === opt
                        ? "bg-[#313436] text-white ring-1 ring-white/15"
                        : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </section>
            <section>
              <p className="mb-2 text-[11px] font-medium text-[#b0b4ba]">比例</p>
              <div className="grid grid-cols-4 gap-1.5">
                {RATIOS.map((r) => {
                  const active = aspectRatio === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onAspectRatioChange(r.id)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-lg px-1 py-2.5 transition",
                        active
                          ? "bg-[#313436] text-white ring-1 ring-white/15"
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
          "inline-flex h-10 min-w-[132px] shrink-0 items-center justify-center gap-1 rounded-full px-4 text-sm font-semibold transition",
          "bg-[linear-gradient(78deg,#2cff9d,#c5f42e)] text-[#1c2024]",
          "hover:brightness-105 active:opacity-90",
          "disabled:pointer-events-none disabled:bg-[#363a3f] disabled:bg-none disabled:text-[#696e77]"
        )}
      >
        {loadingLabel ? (
          <>
            <span className="h-4 w-4 rounded-full border-2 border-[#1c2024]/30 border-t-[#1c2024] animate-spin" />
            <span className="max-w-[100px] truncate text-xs">{loadingLabel}</span>
          </>
        ) : (
          <>
            <Gem className="h-4 w-4" />
            <span className="tabular-nums">{typeof credits === "number" ? credits : 1}</span>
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
