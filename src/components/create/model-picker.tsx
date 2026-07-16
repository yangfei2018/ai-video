"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Clapperboard, ImageIcon, Sparkles, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type ModelIconKind = "video" | "image" | "gpt";

export interface ModelOption {
  id: string;
  name: string;
  credits: number;
  desc?: string;
  icon?: ModelIconKind;
}

const ICON_MAP: Record<ModelIconKind, LucideIcon> = {
  video: Clapperboard,
  image: ImageIcon,
  gpt: Sparkles,
};

/** 模型图标实际图片（本地资源） */
const LOGO_SRC: Partial<Record<ModelIconKind, string>> = {
  video: "/icons/seedream-logo.png",
  image: "/icons/seedream-logo.png",
  gpt: "/icons/gpt-logo.png",
};

function ModelThumb({ kind, active }: { kind?: ModelIconKind; active?: boolean }) {
  const src = kind ? LOGO_SRC[kind] : undefined;

  if (src) {
    return (
      <span
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl",
          kind === "gpt" ? "bg-white" : "bg-[#212225]",
          active && kind !== "gpt" && "ring-1 ring-white/10"
        )}
      >
        <img src={src} alt={kind} className="h-8 w-8 object-contain" />
      </span>
    );
  }

  const Icon = ICON_MAP[kind || "image"];
  return (
    <span
      className={cn(
        "flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl",
        kind === "gpt"
          ? "bg-white text-black"
          : "bg-[#212225] text-[#edeef0]",
        active && kind !== "gpt" && "ring-1 ring-white/10"
      )}
    >
      <Icon className="h-5 w-5" strokeWidth={2} />
    </span>
  );
}

interface ModelPickerProps {
  value: string;
  models: ModelOption[];
  onChange: (id: string) => void;
  disabled?: boolean;
  className?: string;
}

/** wocreate ModelSelector：48 缩略图 + 标题 + 描述 */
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
          "flex w-full items-center gap-3 rounded-xl border border-[#272a2d] px-4 py-4 text-left transition",
          open ? "bg-[#212225]" : "bg-transparent hover:bg-[#212225]",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        <ModelThumb kind={current?.icon} active />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-medium leading-6 text-[#edeef0]">
            {current?.name}
          </span>
          <span className="mt-1 block truncate text-xs leading-4 text-[#b0b4ba]">
            {current?.desc || `${current?.credits ?? 0} 积分/张`}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-[#b0b4ba] transition",
            open && "rotate-180 text-[#edeef0]"
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[min(52vh,360px)] overflow-y-auto rounded-xl border border-[#272a2d] bg-[#18191b] p-1.5 shadow-2xl shadow-black/60">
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
                  active ? "bg-[#212225]" : "hover:bg-[#212225]/70"
                )}
              >
                <ModelThumb kind={m.icon} active={active} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-[#edeef0]">{m.name}</span>
                    <span className="shrink-0 text-[11px] text-[#b0b4ba]">{m.credits}积分</span>
                  </span>
                  {m.desc && (
                    <span className="mt-0.5 block truncate text-[11px] text-[#b0b4ba]">{m.desc}</span>
                  )}
                </span>
                {active && <Check className="h-4 w-4 shrink-0 text-[var(--brand-active)]" strokeWidth={2.5} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
