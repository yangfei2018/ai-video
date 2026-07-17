"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Video, Sparkles, User, LayoutDashboard, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [credits, setCredits] = useState<number | null>(null);
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isLoggedIn = status === "authenticated" && session;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all duration-300",
      scrolled ? "glass-strong border-b border-white/5" : "bg-transparent"
    )}>
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="btn-brand flex h-9 w-9 items-center justify-center rounded-lg glow">
            <Video className="h-5 w-5" />
          </div>
          <span className="hidden sm:inline gradient-text-warm font-semibold text-lg">
            {siteConfig.nameZh}
          </span>
        </Link>

        {/* Nav - 居中 */}
        <nav className="hidden md:flex items-center gap-8">
          {siteConfig.nav.main.map((item) => {
            const isActive =
              item.href === "/create"
                ? pathname.startsWith("/create")
                : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative text-[17px] tracking-wide transition-colors duration-200",
                  isActive
                    ? "text-white font-medium"
                    : "text-white/65 hover:text-white"
                )}
              >
                {item.label}
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full bg-[var(--brand-g1)]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="hidden md:flex items-center gap-3">
          {isLoggedIn ? (
            <>
              <Link
                href="/pricing/topup"
                className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-sm text-white/80 transition hover:border-[var(--brand-active)]/30"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--brand-active)]" />
                <span className="tabular-nums">{credits ?? (session.user as { credits?: number })?.credits ?? 0}</span>
              </Link>
              <Link href="/dashboard" className="text-[17px] text-white/65 hover:text-white transition-colors tracking-wide flex items-center gap-1.5">
                <LayoutDashboard className="h-4 w-4" />仪表盘
              </Link>
              <span className="text-white/20">|</span>
              <span className="text-[17px] text-white/50 flex items-center gap-1.5">
                <User className="h-4 w-4" />{session.user?.name || session.user?.email}
              </span>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="text-[17px] text-white/35 hover:text-white/70 transition-colors tracking-wide flex items-center gap-1.5" title="退出登录">
                <LogOut className="h-4 w-4" />
              </button>
              <Button className="btn-brand gap-1.5 glow border-0" asChild>
                <Link href="/create"><Sparkles className="h-4 w-4" />开始创作</Link>
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-[17px] text-white/65 hover:text-white transition-colors tracking-wide">
                登录
              </Link>
              <Button className="btn-brand gap-1.5 glow border-0" asChild>
                <Link href="/create"><Sparkles className="h-4 w-4" />免费试用</Link>
              </Button>
            </>
          )}
        </div>

        <button className="md:hidden p-2 rounded-lg hover:bg-white/5 text-white/70" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass-strong border-t border-white/5 overflow-hidden">
            <nav className="flex flex-col gap-1 px-6 py-4">
              {siteConfig.nav.main.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                  className={cn("px-4 py-3 text-lg rounded-xl transition-colors",
                    pathname === item.href ? "text-white bg-white/5" : "text-white/70"
                  )}>{item.label}</Link>
              ))}
              <div className="flex gap-2 mt-4 pt-4 border-t border-white/5">
                {isLoggedIn ? (
                  <>
                    <Button variant="outline" className="flex-1 border-white/10 text-white/70" asChild><Link href="/dashboard"><LayoutDashboard className="h-4 w-4 mr-1" />仪表盘</Link></Button>
                    <Button className="btn-brand flex-1 gap-1 border-0" asChild><Link href="/create"><Sparkles className="h-4 w-4" />开始创作</Link></Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" className="flex-1 border-white/10 text-white/70" asChild><Link href="/login">登录</Link></Button>
                    <Button className="btn-brand flex-1 gap-1 border-0" asChild><Link href="/create"><Sparkles className="h-4 w-4" />免费试用</Link></Button>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
