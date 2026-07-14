"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Clock, Monitor, Ratio } from "lucide-react";
import { cn } from "@/lib/utils";

const DURATIONS = ["5", "10", "15"];
const RESOLUTIONS = ["480P", "720P", "1080P", "4K"];
const RATIOS = [
  { id: "9:16", hint: "竖屏", frame: "h-7 w-4" },
  { id: "16:9", hint: "横屏", frame: "h-4 w-7" },
  { id: "1:1", hint: "方形", frame: "h-5 w-5" },
  { id: "4:3", hint: "经典", frame: "h-5 w-6" },
];

type PanelKind = "duration" | "resolution" | "ratio" | null;

function ParamChip({
  label,
  value,
  icon,
  open,
  onOpen,
  onClose,
  children,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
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
    closeTimer.current = setTimeout(onClose, 180);
  };

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open, onClose]);

  return (
    <div
      ref={wrapRef}
      className="relative flex-1 min-w-0"
      onMouseEnter={() => {
        clearClose();
        onOpen();
      }}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        onClick={() => (open ? onClose() : onOpen())}
        className={cn(
          "w-full h-[3.75rem] px-3 rounded-xl border text-left transition-all duration-200",
          "flex items-center gap-2.5",
          open
            ? "border-primary/50 bg-primary/10 shadow-[0_0_0_1px_hsla(239,84%,67%,0.25)]"
            : "border-white/10 bg-card/80 hover:border-white/20 hover:bg-card"
        )}
        aria-expanded={open}
      >
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            open ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"
          )}
        >
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground leading-none mb-1">
            {label}
          </span>
          <span className="block text-sm font-semibold text-foreground tabular-nums truncate">
            {value}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180 text-primary"
          )}
        />
      </button>

      {open && (
        <div
          className="absolute bottom-[calc(100%+8px)] left-0 right-0 z-50 rounded-xl border border-white/10 bg-[#16171c] p-3 shadow-2xl shadow-black/50"
          onMouseEnter={clearClose}
          onMouseLeave={scheduleClose}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function OptionGrid({
  options,
  value,
  onChange,
  render,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  render?: (v: string) => string;
}) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              "rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
              active
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
            )}
          >
            {render ? render(opt) : opt}
          </button>
        );
      })}
    </div>
  );
}

export interface VideoParamsBarProps {
  duration: string;
  resolution: string;
  aspectRatio: string;
  onDurationChange: (v: string) => void;
  onResolutionChange: (v: string) => void;
  onAspectRatioChange: (v: string) => void;
}

/**
 * 创作参数条：三个等宽芯片（时长 / 分辨率 / 比例）
 * 借鉴 CapCut / Runway 的「参数一排 + CTA 单行」层级，
 * 悬停或点击弹出精简选择面板，避免小 pill 贴着大按钮的失衡感。
 */
export function VideoParamsBar({
  duration,
  resolution,
  aspectRatio,
  onDurationChange,
  onResolutionChange,
  onAspectRatioChange,
}: VideoParamsBarProps) {
  const [open, setOpen] = useState<PanelKind>(null);

  return (
    <div className="grid grid-cols-3 gap-2">
      <ParamChip
        label="时长"
        value={`${duration}s`}
        icon={<Clock className="h-4 w-4" />}
        open={open === "duration"}
        onOpen={() => setOpen("duration")}
        onClose={() => setOpen(null)}
      >
        <OptionGrid
          options={DURATIONS}
          value={duration}
          onChange={(v) => {
            onDurationChange(v);
            setOpen(null);
          }}
          render={(v) => `${v} 秒`}
        />
      </ParamChip>

      <ParamChip
        label="分辨率"
        value={resolution}
        icon={<Monitor className="h-4 w-4" />}
        open={open === "resolution"}
        onOpen={() => setOpen("resolution")}
        onClose={() => setOpen(null)}
      >
        <OptionGrid
          options={RESOLUTIONS}
          value={resolution}
          onChange={(v) => {
            onResolutionChange(v);
            setOpen(null);
          }}
        />
      </ParamChip>

      <ParamChip
        label="比例"
        value={aspectRatio}
        icon={<Ratio className="h-4 w-4" />}
        open={open === "ratio"}
        onOpen={() => setOpen("ratio")}
        onClose={() => setOpen(null)}
      >
        <div className="grid grid-cols-2 gap-1.5">
          {RATIOS.map((r) => {
            const active = aspectRatio === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onAspectRatioChange(r.id);
                  setOpen(null);
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-all",
                  active
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                    : "bg-white/5 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "rounded-[2px] border-2 shrink-0",
                    active ? "border-primary-foreground/80" : "border-white/35",
                    r.frame
                  )}
                />
                <span>
                  <span className="block text-sm font-semibold leading-none">{r.id}</span>
                  <span className={cn("block text-[10px] mt-1", active ? "text-primary-foreground/70" : "text-muted-foreground")}>
                    {r.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </ParamChip>
    </div>
  );
}

/** @deprecated 兼容旧导出名 */
export const VideoParamsPopover = VideoParamsBar;
