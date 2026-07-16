"use client";

import { cn } from "@/lib/utils";

export type GenerationMaskKind = "video" | "image";
const ESTIMATE_TOTAL_SEC = { video: 300, image: 75 } as const;

export function estimateRemainLabel(kind: GenerationMaskKind, progress = 0): string {
  const pct = Math.min(99, Math.max(0, progress));
  const total = ESTIMATE_TOTAL_SEC[kind];
  const remainSec = Math.max(20, Math.round(total * (1 - pct / 100)));
  if (remainSec < 60) return `约${Math.max(1, Math.ceil(remainSec / 10) * 10)}秒`;
  return `约${Math.max(1, Math.ceil(remainSec / 60))}分钟`;
}

export function GenerationMask({ kind, progress = 0, className }: {
  kind: GenerationMaskKind; progress?: number; className?: string;
}) {
  const pct = Math.min(99, Math.max(0, Math.round(progress)));
  const eta = estimateRemainLabel(kind, pct);
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]", className)}
      style={{ background: "radial-gradient(ellipse 85% 70% at 50% 35%, #1a3d32 0%, #0f2820 45%, #0a1a14 100%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-40"
        style={{ background: "radial-gradient(circle at 30% 20%, rgb(32 240 216 / 0.12), transparent 45%), radial-gradient(circle at 70% 80%, rgb(138 255 192 / 0.08), transparent 40%)" }} />
      <div className="absolute left-2.5 top-2.5 z-10">
        <span className="inline-flex items-center rounded-md bg-black/45 px-2 py-1 text-[11px] font-medium tracking-wide text-white/90 backdrop-blur-sm">
          生成中 {pct}% · {eta}
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
        <div className="h-full bg-[linear-gradient(90deg,var(--brand-g1),var(--brand-g2))] transition-[width] duration-700 ease-out" style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
    </div>
  );
}
