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
 * 视频 / 图片共用壳。
 * 比例接近 wocreate：左侧控制区约 42%，右侧结果区约 58%。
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
      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            "flex shrink-0 flex-col border-r border-white/[0.06] bg-[#111113]",
            "w-[min(480px,42vw)] min-w-[380px] max-w-[520px]"
          )}
        >
          <div className="pl-8 pr-7 pt-6 pb-4">
            <CreateModeTabs active={active} />
            <h1 className="mt-4 text-[22px] font-semibold tracking-tight text-white">{title}</h1>
            {subtitle && <p className="mt-1.5 text-xs leading-relaxed text-white/40">{subtitle}</p>}
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pl-8 pr-7 pb-5">{left}</div>

          <div className="border-t border-white/[0.06] pl-8 pr-7 py-4">{footer}</div>
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col bg-[#0c0c0e]">
          {rightHeader && (
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] px-8 py-3">
              {rightHeader}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto px-2">{right}</div>
        </main>
      </div>
    </div>
  );
}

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
    <div className="inline-flex rounded-lg bg-white/[0.04] p-0.5">
      {options.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cn(
            "rounded-md px-3.5 py-1.5 text-sm transition",
            value === tab.id
              ? "bg-white/[0.1] font-medium text-white shadow-sm"
              : "text-white/45 hover:text-white/75"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
