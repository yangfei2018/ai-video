"use client";

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CreateShellProps {
  active: "video" | "image";
  title: string;
  subtitle?: string;
  left: ReactNode;
  footer: ReactNode;
  rightHeader?: ReactNode;
  right: ReactNode;
  className?: string;
}

/**
 * 视频 / 图片共用壳 — 对齐 wocreate WorkspaceLayout：
 * 左栏 500px 圆角卡片，右侧历史区自适应滚动。
 * 视频/图片切换由左侧 AppSidebar 负责。
 */
export function CreateShell({
  title,
  subtitle,
  left,
  footer,
  rightHeader,
  right,
  className,
}: CreateShellProps) {
  return (
    <div className={cn("flex h-full min-h-0 flex-1 flex-col bg-[var(--brand-ink)]", className)}>
      <div className="flex min-h-0 flex-1 gap-4 px-4 pb-4 pt-3 md:px-6 md:pb-6">
        <aside
          className={cn(
            // min-h-0 必须：否则 flex 子项按内容撑开，内部 overflow-y-auto 永不生效，底部结果卡被裁切且滚不到
            "flex h-full min-h-0 w-[min(500px,42vw)] min-w-[340px] max-w-[500px] shrink-0 flex-col",
            "overflow-hidden rounded-3xl border border-white/[0.06] bg-[var(--brand-panel)]"
          )}
        >
          <div className="shrink-0 px-6 pt-6">
            <h1 className="text-[20px] font-medium leading-none tracking-tight text-[#edeef0]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-xs leading-relaxed text-[#b0b4ba]">{subtitle}</p>
            )}
          </div>

          {/* 外层只负责限高+滚动；内层自然撑开。勿把 overflow 与 flex-col 叠在同一层，否则子项会被压扁而不是溢出滚动 */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="flex flex-col gap-6 px-6 pb-6 pt-4">{left}</div>
          </div>

          <div className="relative z-20 shrink-0 border-t border-white/[0.04] px-6 py-4">
            {footer}
          </div>
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {rightHeader && (
            <div className="mb-3 flex shrink-0 items-center justify-between gap-3 px-2 pt-1 md:px-4">
              {rightHeader}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-2 md:px-4">{right}</div>
        </main>
      </div>
    </div>
  );
}

/** 文生 / 图生 — 双列 grid，避免选中态遮挡点击 */
export function CreateTypeTabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="grid w-full grid-cols-2 gap-0.5 rounded-lg bg-[#222426] p-0.5"
    >
      {options.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onChange(tab.id);
            }}
            className={cn(
              "relative z-10 h-9 rounded-md text-sm transition",
              active
                ? "border border-[rgba(211,237,248,0.11)] bg-[#313436] font-medium text-[#edeef0]"
                : "border border-transparent text-[rgba(255,255,255,0.55)] hover:bg-[#272a2d] hover:text-[#edeef0]"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
