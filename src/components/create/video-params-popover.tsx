"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, Sparkles } from "lucide-react";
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
 * 创作操作底栏：参数 + 生成并排同高。
 * 参考可灵 / 即梦 / wocreate 底部工具条——控制区和 CTA 同一层级操作，
 * 通过宽度分配和视觉权重拉开主次，而不是「小控件贴大按钮」。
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
    <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-2 shadow-lg shadow-black/20">
      <div className="flex items-stretch gap-3">
        {/* 左侧参数：保证够宽、单行展示，避免文字叠挤 */}
        <div
          ref={wrapRef}
          className="relative min-w-[210px] flex-1"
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
              "flex h-14 w-full items-center gap-3.5 rounded-xl border pl-6 pr-4 text-left transition-all duration-200",
              open
                ? "border-primary/45 bg-primary/15"
                : "border-white/10 bg-black/25 hover:border-white/25 hover:bg-black/35",
              loadingLabel && "opacity-60"
            )}
            aria-expanded={open}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-primary">
              <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                <span className="absolute inset-x-0 top-0.5 h-0.5 rounded-full bg-current" />
                <span className="absolute inset-x-0.5 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-current opacity-70" />
                <span className="absolute inset-x-1 bottom-0.5 h-0.5 rounded-full bg-current opacity-40" />
              </span>
            </span>

            <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
              <span className="text-[10px] leading-none tracking-wide text-white/45">成片参数</span>
              <span className="flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold leading-none text-white">
                <span className="tabular-nums">{duration}s</span>
                <span className="text-white/25">·</span>
                <span>{resolution}</span>
                <span className="text-white/25">·</span>
                <span>{aspectRatio}</span>
              </span>
            </span>

            <ChevronUp
              className={cn(
                "ml-1 h-4 w-4 shrink-0 text-white/40 transition-transform",
                open ? "text-primary" : "rotate-180"
              )}
            />
          </button>

          {open && (
            <div
              className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-[min(100vw-2rem,340px)] rounded-2xl border border-white/10 bg-[#14151a] p-4 shadow-2xl shadow-black/60"
              onMouseEnter={clearClose}
              onMouseLeave={scheduleClose}
            >
              <section className="mb-4">
                <p className="text-[11px] font-medium text-muted-foreground mb-2">时长</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {DURATIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onDurationChange(opt)}
                      className={cn(
                        "rounded-lg py-2.5 text-sm font-semibold transition-all",
                        duration === opt
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                          : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                      )}
                    >
                      {opt}s
                    </button>
                  ))}
                </div>
              </section>

              <section className="mb-4">
                <p className="text-[11px] font-medium text-muted-foreground mb-2">分辨率</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {RESOLUTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onResolutionChange(opt)}
                      className={cn(
                        "rounded-lg py-2.5 text-xs font-semibold transition-all",
                        resolution === opt
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                          : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <p className="text-[11px] font-medium text-muted-foreground mb-2">比例</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {RATIOS.map((r) => {
                    const active = aspectRatio === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => onAspectRatioChange(r.id)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 rounded-lg py-2.5 px-1 transition-all",
                          active
                            ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                            : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "rounded-[2px] border-2",
                            active ? "border-primary-foreground/85" : "border-white/35",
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

        {/* 右侧生成：按内容宽度，不抢参数区空间 */}
        <button
          type="button"
          onClick={onGenerate}
          disabled={disabled}
          className={cn(
            "flex h-14 shrink-0 items-center justify-center gap-2 rounded-xl px-5 font-semibold text-white transition-all duration-200",
            "bg-gradient-to-r from-[#6366f1] to-[#a855f7]",
            "shadow-lg shadow-[#6366f1]/25 hover:shadow-[#6366f1]/40 hover:brightness-110",
            "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
          )}
        >
          {loadingLabel ? (
            <>
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              <span className="text-sm sm:text-base">{loadingLabel}</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 fill-white/20" />
              <span className="text-sm sm:text-base">生成视频</span>
              {typeof credits === "number" && (
                <span className="ml-0.5 rounded-md bg-black/20 px-2 py-0.5 text-xs font-medium tabular-nums">
                  {credits} 积分
                </span>
              )}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/** 兼容旧导出名 */
export function VideoParamsBar(props: Omit<CreateActionBarProps, "onGenerate" | "credits" | "disabled" | "loadingLabel"> & {
  onGenerate?: () => void;
}) {
  return (
    <CreateActionBar
      {...props}
      onGenerate={props.onGenerate || (() => {})}
    />
  );
}

export const VideoParamsPopover = VideoParamsBar;
