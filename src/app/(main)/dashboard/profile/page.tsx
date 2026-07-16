"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Copy, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface ProfileData {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  avatar: string | null;
  inviteCode: string;
  removeAiWatermark: boolean;
  credits: number;
}

function ProfileRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/5 py-5 last:border-0">
      <span className="shrink-0 text-sm text-white/50">{label}</span>
      <div className="flex min-w-0 items-center justify-end gap-2 text-sm text-[#edeef0]">
        {children}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { status } = useSession();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [renameOpen, setRenameOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/user/profile");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "加载失败");
      setProfile(data.data);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status === "authenticated") loadProfile();
  }, [status, router, loadProfile]);

  async function handleRename() {
    const trimmed = newName.trim();
    if (!trimmed) {
      toast.error("用户名不能为空");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "保存失败");
      setProfile(data.data);
      setRenameOpen(false);
      toast.success("用户名已更新");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  function copyInviteCode() {
    if (!profile?.inviteCode) return;
    navigator.clipboard.writeText(profile.inviteCode).then(
      () => toast.success("邀请码已复制"),
      () => toast.error("复制失败")
    );
  }

  const initial = profile?.name?.charAt(0) || profile?.email?.charAt(0) || profile?.phone?.charAt(0) || "U";

  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-white/40">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="mx-auto max-w-lg px-4 py-10 md:px-6">
      <h1 className="mb-10 text-center text-xl font-semibold text-[#edeef0]">基本信息</h1>

      <div className="mb-10 flex justify-center">
        {profile.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.avatar}
            alt=""
            className="h-24 w-24 rounded-full object-cover ring-2 ring-[var(--brand-active)]/30"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-g1)] to-[var(--brand-g2)] text-3xl font-bold text-[#0c0c0e]">
            {initial.toUpperCase()}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-white/5 bg-white/[0.02] px-5">
        <ProfileRow label="用户名">
          <span className="truncate">{profile.name || "未设置"}</span>
          <button
            type="button"
            onClick={() => {
              setNewName(profile.name || "");
              setRenameOpen(true);
            }}
            className="shrink-0 text-white/40 transition hover:text-[var(--brand-active)]"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </ProfileRow>

        <ProfileRow label="登录邮箱">
          {profile.email ? (
            <span className="truncate">{profile.email}</span>
          ) : (
            <>
              <span className="text-white/40">未绑定</span>
              <button
                type="button"
                onClick={() => toast.info("暂未开放，请使用注册邮箱登录")}
                className="shrink-0 text-sm text-emerald-400 transition hover:text-emerald-300"
              >
                添加
              </button>
            </>
          )}
        </ProfileRow>

        <ProfileRow label="手机号">
          <span>{profile.phone || "未绑定"}</span>
        </ProfileRow>

        <ProfileRow label="密码">
          <span className="tracking-widest text-white/60">********</span>
          <button
            type="button"
            onClick={() => toast.info("请通过登录页重置或联系客服")}
            className="shrink-0 text-white/40 transition hover:text-[var(--brand-active)]"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </ProfileRow>

        <ProfileRow label="邀请码">
          <span className="font-mono text-[var(--brand-active)]">{profile.inviteCode}</span>
          <button
            type="button"
            onClick={copyInviteCode}
            className="shrink-0 text-white/40 transition hover:text-[var(--brand-active)]"
          >
            <Copy className="h-4 w-4" />
          </button>
        </ProfileRow>
      </div>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="border-white/10 bg-[#141416] text-[#edeef0] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>修改用户名</DialogTitle>
          </DialogHeader>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="输入新用户名"
            className="border-white/10 bg-white/5"
            maxLength={32}
          />
          <DialogFooter className="border-white/5 bg-transparent">
            <Button variant="outline" onClick={() => setRenameOpen(false)} className="border-white/10">
              取消
            </Button>
            <Button className="btn-brand border-0" onClick={handleRename} disabled={saving}>
              {saving ? "保存中…" : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
