"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_TIERS = ["1K", "2K", "4K"] as const;
const COUNTS = [1, 2, 3, 4] as const;
const RATIOS = [
  { id: "9:16", hint: "竖屏", frame: "h-6 w-3.5" },
  { id: "16:9", hint: "横屏", frame: "h-3.5 w-6" },
  { id: "1:1", hint: "方形", frame: "h-5 w-5" },
  { id: "3:4", hint: "海报", frame: "h-5.5 w-4" },
];

export interface ImageActionBarProps {
  model: string;
  models: Array<{ id: string; name: string; credits: number }>;
  sizeTier: string;
  aspectRatio: string;
  n: number;
  credits?: number;
  disabled?: boolean;
  loadingLabel?: string | null;
  onModelChange: (v: string) => void;
  onSizeTierChange: (v: string) => void;
  onAspectRatioChange: (v: string) => void;
  onNChange: (v: number) => void;
  onGenerate: () => void;
}

export function ImageActionBar({
  model,
  models,
  sizeTier,
  aspectRatio,
  n,
  credits,
  disabled,
  loadingLabel,
  onModelChange,
  onSizeTierChange,
  onAspectRatioChange,
  onNChange,
  onGenerate,
}: ImageActionBarProps) {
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

  const modelName = models.find((m) => m.id === model)?.name || model;

  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-2 shadow-lg shadow-black/20">
      <div className="flex items-stretch gap-2">
        <div
          ref={wrapRef}
          className="relative flex-[1.15] min-w-0"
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
              "w-full h-14 px-3.5 rounded-xl border transition-all duration-200",
              "flex items-center gap-3 text-left",
              open
                ? "border-primary/45 bg-primary/15"
                : "border-white/10 bg-black/25 hover:border-white/25 hover:bg-black/35",
              loadingLabel && "opacity-60"
            )}
            aria-expanded={open}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-primary">
              <span className="relative flex h-4 w-4 items-center justify-center">
                <span className="absolute inset-x-0 top-0.5 h-0.5 rounded-full bg-current" />
                <span className="absolute inset-x-0.5 top-1/2 -translate-y-1/2 h-0.5 rounded-full bg-current opacity-70" />
                <span className="absolute inset-x-1 bottom-0.5 h-0.5 rounded-full bg-current opacity-40" />
              </span>
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-[10px] text-muted-foreground leading-none mb-1.5">出图参数</span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground truncate">
                <span className="truncate max-w-[7rem]">{modelName}</span>
                <span className="text-white/20 font-normal">·</span>
                <span>{sizeTier}</span>
                <span className="text-white/20 font-normal">·</span>
                <span>{aspectRatio}</span>
                <span className="text-white/20 font-normal">·</span>
                <span>×{n}</span>
              </span>
            </span>

            <ChevronUp
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                open ? "text-primary" : "rotate-180"
              )}
            />
          </button>

          {open && (
            <div
              className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-[min(100vw-2rem,360px)] rounded-2xl border border-white/10 bg-[#14151a] p-4 shadow-2xl shadow-black/60"
              onMouseEnter={clearClose}
              onMouseLeave={scheduleClose}
            >
              <section className="mb-4">
                <p className="text-[11px] font-medium text-muted-foreground mb-2">模型</p>
                <div className="grid grid-cols-1 gap-1.5">
                  {models.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onModelChange(m.id)}
                      className={cn(
                        "rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-all",
                        model === m.id
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                          : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                      )}
                    >
                      <span>{m.name}</span>
                      <span className="ml-2 text-xs opacity-70">{m.credits} 积分/张</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="mb-4">
                <p className="text-[11px] font-medium text-muted-foreground mb-2">清晰度</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {SIZE_TIERS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSizeTierChange(opt)}
                      className={cn(
                        "rounded-lg py-2.5 text-sm font-semibold transition-all",
                        sizeTier === opt
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                          : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </section>

              <section className="mb-4">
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

              <section>
                <p className="text-[11px] font-medium text-muted-foreground mb-2">生成条数</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {COUNTS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onNChange(opt)}
                      className={cn(
                        "rounded-lg py-2.5 text-sm font-semibold transition-all",
                        n === opt
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                          : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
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
            "flex-[1.35] h-14 rounded-xl px-4 font-semibold text-white transition-all duration-200",
            "bg-gradient-to-r from-[#6366f1] to-[#a855f7]",
            "shadow-lg shadow-[#6366f1]/25 hover:shadow-[#6366f1]/40 hover:brightness-110",
            "active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
            "flex items-center justify-center gap-2"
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
              <span className="text-sm sm:text-base">生成图片</span>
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
