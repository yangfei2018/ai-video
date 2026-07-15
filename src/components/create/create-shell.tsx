"use client";

import { ReactNode } from "react";
import { CreateModeTabs } from "@/components/create/create-mode-tabs";
import { cn } from "@/lib/utils";

interface CreateShellProps {
  active: "video" | "image";
  title: string;
  subtitle?: string;
  /** 左侧可滚动主内容（提示词、上传等） */
  left: ReactNode;
  /** 左侧底栏（模型旁参数 + 生成） */
  footer: ReactNode;
  /** 右侧顶栏 */
  rightHeader?: ReactNode;
  /** 右侧主内容 */
  right: ReactNode;
  className?: string;
}

/**
 * 视频 / 图片共用壳：左侧固定控制栏 + 右侧结果区（对标 wocreate）。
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
        <aside className="flex w-full max-w-[400px] shrink-0 flex-col border-r border-white/[0.06] bg-[#111113]">
          <div className="px-5 pt-5 pb-3">
            <CreateModeTabs active={active} />
            <h1 className="mt-3 text-[22px] font-semibold tracking-tight text-white">{title}</h1>
            {subtitle && <p className="mt-1 text-xs text-white/40">{subtitle}</p>}
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 pb-4">{left}</div>

          <div className="border-t border-white/[0.06] px-4 py-3">{footer}</div>
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col bg-[#0c0c0e]">
          {rightHeader && (
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] px-5 py-3">
              {rightHeader}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">{right}</div>
        </main>
      </div>
    </div>
  );
}

/** 文生 / 图生 轻量分段 */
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
