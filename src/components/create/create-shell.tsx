"use client";

import { ReactNode } from "react";
import { CreateModeTabs } from "@/components/create/create-mode-tabs";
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
 */
export function CreateShell({
  active,
  title,
  subtitle,
  left,
  footer,
  rightHeader,
  right,
  className,
}: CreateShellProps) {
  return (
    <div className={cn("flex h-[calc(100vh-4rem)] flex-col bg-[#0c0c0e]", className)}>
      <div className="flex min-h-0 flex-1 gap-4 px-6 pb-6 pt-3">
        <aside
          className={cn(
            "flex w-[min(500px,42vw)] min-w-[360px] max-w-[500px] shrink-0 flex-col",
            "overflow-hidden rounded-3xl border border-[#212225] bg-[#18191b]"
          )}
        >
          <div className="flex flex-col gap-4 px-6 pt-6">
            <CreateModeTabs active={active} />
            <div>
              <h1 className="text-[20px] font-medium leading-none tracking-tight text-[#edeef0]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-2 text-xs leading-relaxed text-[#b0b4ba]">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pb-4 pt-4">
            {left}
          </div>

          <div className="px-6 pb-6 pt-2">{footer}</div>
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          {rightHeader && (
            <div className="mb-3 flex shrink-0 items-center justify-between gap-3 px-4 pt-1">
              {rightHeader}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-4">{right}</div>
        </main>
      </div>
    </div>
  );
}

/** 文生图 / 图生图 — 全宽 segmented，对齐 wocreate */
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
    <div className="flex w-full overflow-hidden rounded-lg bg-[#222426]">
      {options.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative flex h-9 flex-1 items-center justify-center text-sm transition",
              active
                ? "rounded-lg border border-[rgba(211,237,248,0.11)] bg-[#313436] font-medium text-[#edeef0]"
                : "text-[rgba(255,255,255,0.55)] hover:bg-[#272a2d]/hover:text-[#edeef0]"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
