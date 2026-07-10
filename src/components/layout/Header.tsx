"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Video, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all duration-300",
      scrolled ? "glass-strong border-b border-white/5" : "bg-transparent"
    )}>
      {/* 对标 wocreate: 1320px 内宽, 70px 高, 60px 两侧留白 */}
      <div className="mx-auto flex h-[70px] items-center max-w-[1320px] px-[60px]">
        {/* Logo — 左侧 */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0 mr-8">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white shadow-lg shadow-[#6366f1]/20">
            <Video className="h-5 w-5" />
          </div>
          <span className="hidden lg:inline gradient-text-warm font-semibold text-lg">
            {siteConfig.nameZh}
          </span>
        </Link>

        {/* 导航 — 左对齐，宽松间距 */}
        <nav className="hidden md:flex items-center gap-5">
          {siteConfig.nav.main.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-2 text-base transition-colors duration-200",
                  isActive
                    ? "text-white font-medium"
                    : "text-white/65 hover:text-white"
                )}
              >
                {item.label}
                {isActive && (
                  <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-2/3 h-0.5 rounded-full bg-gradient-to-r from-transparent via-[#6366f1] to-transparent" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* 右侧操作区 — 推到最右边 */}
        <div className="hidden md:flex items-center gap-3 ml-auto">
          <Button variant="ghost" className="text-white/65 hover:text-white text-base font-normal" asChild>
            <Link href="/login">登录</Link>
          </Button>
          <Button className="gap-1.5 bg-gradient-to-r from-[#6366f1] to-[#a855f7] hover:from-[#6366f1]/90 hover:to-[#a855f7]/90 text-white shadow-lg shadow-[#6366f1]/20 text-sm" asChild>
            <Link href="/create"><Sparkles className="h-4 w-4" />免费试用</Link>
          </Button>
        </div>

        {/* 移动端 */}
        <button className="md:hidden p-2 rounded-lg hover:bg-white/5 text-white/70 ml-auto" onClick={() => setMobileOpen(!mobileOpen)}>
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
                  className={cn("px-4 py-3 text-base rounded-xl transition-colors",
                    pathname === item.href ? "text-white bg-white/5" : "text-white/70 hover:text-white hover:bg-white/5"
                  )}>{item.label}</Link>
              ))}
              <div className="flex gap-2 mt-4 pt-4 border-t border-white/5">
                <Button variant="outline" className="flex-1 border-white/10 text-white/70" asChild><Link href="/login">登录</Link></Button>
                <Button className="flex-1 gap-1 bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white" asChild>
                  <Link href="/create"><Sparkles className="h-4 w-4" />免费试用</Link>
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
