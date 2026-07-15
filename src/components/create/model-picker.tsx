"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModelOption {
  id: string;
  name: string;
  credits: number;
  desc?: string;
  /** 展示用首字母或短标签，缺省取 name 首字 */
  badge?: string;
}

interface ModelPickerProps {
  value: string;
  models: ModelOption[];
  onChange: (id: string) => void;
  disabled?: boolean;
  className?: string;
}

/** wocreate 风格：触发条 + 卡片列表下拉（图标/名称/描述/勾选） */
export function ModelPicker({ value, models, onChange, disabled, className }: ModelPickerProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const current = models.find((m) => m.id === value) || models[0];

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition",
          open
            ? "border-indigo-400/40 bg-white/[0.08]"
            : "border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.07]",
          disabled && "opacity-50 pointer-events-none"
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/30 to-violet-500/30 text-sm font-semibold text-indigo-200 ring-1 ring-white/10">
          {(current?.badge || current?.name || "?").slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-white">{current?.name}</span>
          <span className="block truncate text-[11px] text-white/40">
            {current?.credits ?? 0} 积分
            {current?.desc ? ` · ${current.desc}` : ""}
          </span>
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-white/40 transition", open && "rotate-180 text-indigo-300")}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[min(52vh,360px)] overflow-y-auto rounded-xl border border-white/10 bg-[#1a1a1e] p-1.5 shadow-2xl shadow-black/60">
          {models.map((m) => {
            const active = m.id === value;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onChange(m.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition",
                  active ? "bg-white/[0.08]" : "hover:bg-white/[0.05]"
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold ring-1",
                    active
                      ? "bg-indigo-500/25 text-indigo-200 ring-indigo-400/30"
                      : "bg-white/[0.06] text-white/70 ring-white/10"
                  )}
                >
                  {(m.badge || m.name).slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-white">{m.name}</span>
                    <span className="shrink-0 text-[11px] text-white/35">{m.credits}积分</span>
                  </span>
                  {m.desc && (
                    <span className="mt-0.5 block truncate text-[11px] text-white/40">{m.desc}</span>
                  )}
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-indigo-400" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
