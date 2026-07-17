"use client";

import { useEffect, useId, useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type GenerationMaskKind = "video" | "image";
const ESTIMATE_TOTAL_SEC = { video: 300, image: 90 } as const;

const STEPS = [
  { label: "解析提示词", atPct: 0 },
  { label: "AI 优化脚本", atPct: 25 },
  { label: "提交生成任务", atPct: 50 },
  { label: "模型渲染中", atPct: 75 },
];

/**
 * 仅覆盖「当前这一张」媒体卡片，不要铺满整个历史列表。
 */
export function GenerationMask({
  kind,
  progress = 0,
  className,
  children,
}: {
  kind: GenerationMaskKind;
  progress?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const gradId = useId().replace(/:/g, "");
  const pct = Math.min(99, Math.max(0, Math.round(progress)));
  const totalSec = ESTIMATE_TOTAL_SEC[kind];
  const remainSec = Math.max(5, Math.round(totalSec * (1 - pct / 100)));
  const eta =
    remainSec < 60
      ? `约${remainSec}秒`
      : `约${Math.ceil(remainSec / 60)}分钟`;
  const [currentStep, setCurrentStep] = useState(0);
  const [dots, setDots] = useState("");

  useEffect(() => {
    const stepIdx = STEPS.findLastIndex((s) => pct >= s.atPct);
    setCurrentStep(Math.max(0, stepIdx));
  }, [pct]);

  useEffect(() => {
    const t = setInterval(() => setDots((d) => (d.length >= 3 ? "" : d + ".")), 500);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-xl",
        className
      )}
    >
      <div className="absolute inset-0 bg-[#0c0c0e]/78 backdrop-blur-[2px]" />
      <div className="absolute left-1/2 top-1/3 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--brand-g1)]/12 blur-[64px]" />

      <div className="relative flex flex-col items-center gap-3 px-3">
        <div className="relative">
          <svg className="h-16 w-16 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="3"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - pct / 100)}`}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="var(--brand-g1)" />
                <stop offset="100%" stopColor="var(--brand-g2)" />
              </linearGradient>
            </defs>
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-white">
            {pct}%
          </span>
        </div>

        <p className="text-xs font-medium text-white/90">
          正在生成{kind === "video" ? "视频" : "图片"}
          {dots}
        </p>
        <p className="-mt-2 text-[11px] text-white/40">{eta}</p>

        <div className="mt-1 flex flex-col gap-1">
          {STEPS.map((s, i) => {
            const done = i < currentStep;
            const active = i === currentStep;
            return (
              <div
                key={s.label}
                className={cn(
                  "flex items-center gap-1.5 text-[10px] transition-colors duration-300",
                  done && "text-white/45",
                  active && "text-white/85",
                  !done && !active && "text-white/20"
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-3 w-3 text-[var(--brand-active)]" />
                ) : active ? (
                  <Loader2 className="h-3 w-3 animate-spin text-[var(--brand-active)]" />
                ) : (
                  <span className="ml-[10px] h-1 w-1 rounded-full bg-white/20" />
                )}
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>
      </div>
      {children}
    </div>
  );
}
