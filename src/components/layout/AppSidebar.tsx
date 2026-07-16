"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Clapperboard,
  Image as ImageIcon,
  LayoutDashboard,
  Library,
  LogOut,
  Sparkles,
  User,
  Video,
  Wallet,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "灵感发现", href: "/", icon: Sparkles, match: (p: string) => p === "/" },
  { label: "视频创作", href: "/create", icon: Video, match: (p: string) => p === "/create" },
  {
    label: "图片创作",
    href: "/create/image",
    icon: ImageIcon,
    match: (p: string) => p.startsWith("/create/image"),
  },
  {
    label: "模板市场",
    href: "/templates",
    icon: Clapperboard,
    match: (p: string) => p.startsWith("/templates"),
  },
  {
    label: "生成记录",
    href: "/dashboard/generations",
    icon: Library,
    match: (p: string) => p.startsWith("/dashboard/generations"),
  },
  {
    label: "资产库",
    href: "/dashboard/assets",
    icon: LayoutDashboard,
    match: (p: string) => p.startsWith("/dashboard/assets") || p === "/dashboard",
  },
  {
    label: "积分购买",
    href: "/pricing",
    icon: Wallet,
    match: (p: string) => p.startsWith("/pricing"),
  },
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isLoggedIn = status === "authenticated" && session;

  return (
    <aside className="flex h-screen w-[240px] shrink-0 flex-col gap-6 bg-[#0c0c0e] px-3 py-6">
      <Link href="/" className="flex items-center gap-2 px-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(78deg,#2cff9d,#c5f42e)] text-[#1c2024]">
          <Video className="h-5 w-5" />
        </span>
        <span className="truncate text-base font-semibold text-[#edeef0]">{siteConfig.nameZh}</span>
      </Link>

      <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        {NAV.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition",
                active
                  ? "bg-white/5 font-semibold text-[#97ff56]"
                  : "text-[#b0b4ba] hover:bg-white/5 hover:text-[#edeef0]"
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.25 : 1.75} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-col gap-3 px-1">
        {isLoggedIn ? (
          <>
            <div className="flex items-center gap-2 truncate px-2 text-sm text-[#b0b4ba]">
              <User className="h-4 w-4 shrink-0" />
              <span className="truncate">{session.user?.name || session.user?.email}</span>
            </div>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm text-[#b0b4ba] transition hover:bg-white/5 hover:text-[#edeef0]"
            >
              <LogOut className="h-4 w-4" />
              退出登录
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="flex items-center justify-center rounded-full bg-[linear-gradient(78deg,#2cff9d,#c5f42e)] px-3 py-2.5 text-sm font-semibold text-[#1c2024]"
          >
            登录 / 注册
          </Link>
        )}
      </div>
    </aside>
  );
}
