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
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-xl group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-r from-[#2cff9d] to-[#c5f42e] text-black font-bold shadow-lg shadow-[#2cff9d]/20 group-hover:shadow-[#2cff9d]/40 transition-shadow">
            <Video className="h-5 w-5" />
          </div>
          <span className="hidden sm:inline gradient-text-warm font-bold">
            {siteConfig.nameZh}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {siteConfig.nav.main.map((item) => (
            <Link key={item.href} href={item.href} className={cn(
              "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200",
              pathname === item.href
                ? "text-primary bg-primary/10"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            )}>{item.label}</Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" asChild>
            <Link href="/login">登录</Link>
          </Button>
          <Button size="sm" className="gap-1.5 bg-gradient-to-r from-[#2cff9d] to-[#c5f42e] hover:from-[#2cff9d]/90 hover:to-[#c5f42e]/90 text-black font-semibold shadow-lg shadow-[#2cff9d]/20" asChild>
            <Link href="/create"><Sparkles className="h-3.5 w-3.5" />免费试用</Link>
          </Button>
        </div>

        <button className="md:hidden p-2 rounded-lg hover:bg-white/5 text-muted-foreground" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass-strong border-t border-white/5 overflow-hidden">
            <nav className="container mx-auto flex flex-col gap-1 px-4 py-4">
              {siteConfig.nav.main.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={cn(
                  "px-4 py-3 text-sm font-medium rounded-xl transition-colors", pathname === item.href ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                )}>{item.label}</Link>
              ))}
              <div className="flex gap-2 mt-4 pt-4 border-t border-white/5">
                <Button variant="outline" size="sm" className="flex-1 border-white/10" asChild><Link href="/login">登录</Link></Button>
                <Button size="sm" className="flex-1 gap-1" asChild><Link href="/create"><Sparkles className="h-3.5 w-3.5" />免费试用</Link></Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
