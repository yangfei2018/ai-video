"use client";

import { useEffect, useState } from "react";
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
        "pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden rounded-2xl",
        className
      )}
    >
      {/* 背景渐变 + 模糊 */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0c0c0f]/90 via-[#111118]/95 to-[#0c0c0f]/90 backdrop-blur-sm" />

      {/* 紫色光晕 */}
      <div className="absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6366f1]/15 blur-[80px]" />
      <div className="absolute bottom-1/4 left-1/3 h-48 w-48 rounded-full bg-[#a855f7]/10 blur-[60px]" />

      {/* 中央卡片 */}
      <div className="relative flex flex-col items-center gap-5">
        {/* 进度环 */}
        <div className="relative">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r="42"
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="3"
            />
            <circle
              cx="50" cy="50" r="42"
              fill="none"
              stroke="url(#g)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - pct / 100)}`}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
            <defs>
              <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#a855f7" />
              </linearGradient>
            </defs>
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-white">
            {pct}%
          </span>
        </div>

        {/* 状态文字 */}
        <p className="text-sm font-medium text-white/90">
          正在生成{kind === "video" ? "视频" : "图片"}{dots}
        </p>
        <p className="-mt-3 text-xs text-white/40">{eta}</p>

        {/* 步骤列表 */}
        <div className="mt-2 flex flex-col gap-1.5">
          {STEPS.map((s, i) => {
            const done = i < currentStep;
            const active = i === currentStep;
            return (
              <div
                key={s.label}
                className={cn(
                  "flex items-center gap-2 text-xs transition-colors duration-300",
                  done && "text-white/50",
                  active && "text-white/90",
                  !done && !active && "text-white/20"
                )}
              >
                {done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : active ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#a78bfa]" />
                ) : (
                  <span className="ml-[14px] h-1 w-1 rounded-full bg-white/20" />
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
