"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  ChevronDown,
  LogOut,
  Settings,
  Sparkles,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

function displayName(session: {
  user?: {
    id?: string;
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  };
}): string {
  const u = session.user;
  if (!u) return "用户";
  const raw = u.phone || u.name || u.email || u.id || "";
  if (!raw) return "用户";
  if (raw.length > 12) return raw.slice(0, 8) + "…";
  return raw;
}

function avatarInitial(session: {
  user?: { name?: string | null; email?: string | null; phone?: string | null };
}): string {
  const u = session.user;
  const src = u?.name || u?.email || u?.phone || "U";
  return src.charAt(0).toUpperCase();
}

function WatermarkSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [removeAiWatermark, setRemoveAiWatermark] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (!open) return;
    setCountdown(2);
    setLoading(true);
    fetch("/api/user/profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.data) setRemoveAiWatermark(Boolean(data.data.removeAiWatermark));
      })
      .catch(() => toast.error("加载设置失败"))
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open || countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [open, countdown]);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeAiWatermark }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");
      toast.success("水印设置已更新");
      onOpenChange(false);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSubmitting(false);
    }
  }, [removeAiWatermark, onOpenChange]);

  const submitLabel =
    countdown > 0 ? `提交 (${countdown}s)` : "提交";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-white/10 bg-[#141416] text-[#edeef0] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[#edeef0]">AI水印设置</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 text-sm leading-relaxed text-white/70">
          <p>
            根据相关法律法规要求，AI 视频工坊生成的内容需添加「AI生成」标识，避免公众混淆。
          </p>
          <p>您可以申请去除该「AI生成」水印。</p>
          <p>
            若去除水印，您在其他平台发布时须自行完成 AI 生成内容标注，并承担未标注的全部法律责任。
          </p>
        </div>

        <div className="space-y-4 py-1">
          <div className="flex items-start justify-between gap-4 rounded-xl border border-white/5 bg-white/[0.03] p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-[#edeef0]">去「AI生成」水印</p>
              <p className="mt-1 text-xs leading-relaxed text-white/45">
                打开后，您在本平台创作的内容将不再添加「AI生成」水印，平台品牌水印仍可能保留。
              </p>
            </div>
            <Switch
              checked={removeAiWatermark}
              onCheckedChange={setRemoveAiWatermark}
              disabled={loading}
            />
          </div>
        </div>

        <DialogFooter className="border-white/5 bg-transparent">
          <Button
            className="btn-brand w-full border-0 sm:w-auto"
            onClick={handleSubmit}
            disabled={loading || submitting || countdown > 0}
          >
            {submitting ? "提交中…" : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UserAccountBar() {
  const { data: session, status } = useSession();
  const [credits, setCredits] = useState<number | null>(null);
  const [watermarkOpen, setWatermarkOpen] = useState(false);

  const isLoggedIn = status === "authenticated" && session;

  useEffect(() => {
    if (!isLoggedIn) return;
    const initial = (session.user as { credits?: number })?.credits;
    if (typeof initial === "number") setCredits(initial);

    fetch("/api/user/credits")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.data?.balance != null) setCredits(data.data.balance);
      })
      .catch(() => {});
  }, [isLoggedIn, session]);

  if (status === "loading") return null;

  if (!isLoggedIn) {
    return (
      <Link
        href="/login"
        className="text-sm text-white/60 transition hover:text-[var(--brand-active)]"
      >
        登录
      </Link>
    );
  }

  const balance = credits ?? (session.user as { credits?: number })?.credits ?? 0;

  return (
    <>
      <div className="flex items-center gap-3">
        <Link
          href="/pricing/topup"
          className={cn(
            "flex items-center gap-1.5 rounded-full border border-white/5 bg-white/5 px-3 py-1.5 text-sm transition",
            "shadow-[0_0_12px_rgba(32,240,216,0.08)] hover:border-[var(--brand-active)]/30 hover:bg-white/[0.08]"
          )}
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--brand-active)]" />
          <span className="tabular-nums font-medium text-white">{balance}</span>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 outline-none transition hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-[var(--brand-active)]/40"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-g1)] to-[var(--brand-g2)] text-sm font-semibold text-[#0c0c0e]">
              {avatarInitial(session)}
            </span>
            <span className="max-w-[120px] truncate text-sm text-white/80">
              {displayName(session)}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-white/40" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="min-w-44 border-white/10 bg-[#1a1a1e] text-[#edeef0]"
          >
            <DropdownMenuItem className="p-0">
              <Link
                href="/dashboard/profile"
                className="flex w-full items-center gap-2 px-1.5 py-1"
              >
                <User className="h-4 w-4" />
                个人中心
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setWatermarkOpen(true)}>
              <Settings className="h-4 w-4" />
              AI水印设置
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-white/10" />
            <DropdownMenuItem
              variant="destructive"
              onClick={() => signOut({ callbackUrl: "/" })}
            >
              <LogOut className="h-4 w-4" />
              退出
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <WatermarkSettingsDialog open={watermarkOpen} onOpenChange={setWatermarkOpen} />
    </>
  );
}
