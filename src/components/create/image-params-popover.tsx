"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Gem, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_TIERS = ["1K", "2K", "4K"] as const;
const COUNTS = [1, 2, 3, 4] as const;
const RATIOS = [
  { id: "9:16", hint: "竖屏", frame: "h-6 w-3.5" },
  { id: "16:9", hint: "横屏", frame: "h-3.5 w-6" },
  { id: "1:1", hint: "方形", frame: "h-5 w-5" },
  { id: "3:4", hint: "海报", frame: "h-5.5 w-4" },
];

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

/** 底栏单行：参数 pill + 条数 + 霓虹绿生成钮（对齐 wocreate） */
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
  const [paramsOpen, setParamsOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);
  const paramsRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!paramsOpen && !countOpen) return;
    const onDoc = (e: MouseEvent) => {
      const t = e.target as Node;
      if (paramsOpen && !paramsRef.current?.contains(t)) setParamsOpen(false);
      if (countOpen && !countRef.current?.contains(t)) setCountOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [paramsOpen, countOpen]);

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-2">
        <div ref={paramsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setParamsOpen((v) => !v);
              setCountOpen(false);
            }}
            disabled={loading}
            className={cn(
              "inline-flex h-8 items-center gap-2 rounded-full bg-[#212225] px-3 text-xs text-[#edeef0] transition hover:bg-[#272a2d]",
              paramsOpen && "bg-[#272a2d]",
              loading && "opacity-60"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#b0b4ba]" />
            <span>{sizeTier}</span>
            <span className="h-3 w-px bg-white/15" />
            <span>{aspectRatio}</span>
          </button>

          {paramsOpen && (
            <div className="absolute bottom-[calc(100%+10px)] left-0 z-50 w-[300px] rounded-2xl border border-[#272a2d] bg-[#141516] p-4 shadow-2xl shadow-black/60">
              <section className="mb-4">
                <p className="mb-2 text-[11px] font-medium text-[#b0b4ba]">清晰度</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {SIZE_TIERS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onSizeTierChange(opt)}
                      className={cn(
                        "rounded-lg py-2.5 text-sm font-semibold transition",
                        sizeTier === opt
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

        <div ref={countRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setCountOpen((v) => !v);
              setParamsOpen(false);
            }}
            disabled={loading}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full bg-[#212225] px-3 text-xs text-[#edeef0] transition hover:bg-[#272a2d]",
              countOpen && "bg-[#272a2d]",
              loading && "opacity-60"
            )}
          >
            <span>{n}条</span>
            <ChevronDown className={cn("h-3 w-3 text-[#b0b4ba] transition", countOpen && "rotate-180")} />
          </button>
          {countOpen && (
            <div className="absolute bottom-[calc(100%+10px)] left-0 z-50 min-w-[88px] overflow-hidden rounded-xl border border-[#272a2d] bg-[#141516] py-1 shadow-2xl">
              {COUNTS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onNChange(opt);
                    setCountOpen(false);
                  }}
                  className={cn(
                    "flex w-full px-3 py-2 text-left text-sm transition",
                    n === opt ? "bg-[#212225] text-white" : "text-[#b0b4ba] hover:bg-[#212225] hover:text-white"
                  )}
                >
                  {opt}条
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onGenerate}
        disabled={disabled || loading}
        className={cn(
          "inline-flex h-10 w-[132px] shrink-0 items-center justify-center gap-1 rounded-full px-4 text-sm font-semibold transition",
          "bg-[linear-gradient(78deg,#2cff9d,#c5f42e)] text-[#1c2024]",
          "hover:brightness-105 active:opacity-90",
          "disabled:pointer-events-none disabled:bg-[#363a3f] disabled:text-[#696e77] disabled:bg-none"
        )}
      >
        {loading ? (
          <span className="h-4 w-4 rounded-full border-2 border-[#1c2024]/30 border-t-[#1c2024] animate-spin" />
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

export const ImageActionBar = ImageToolbar;
