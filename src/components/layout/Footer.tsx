import Link from "next/link";
import { Video, Heart } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/5 bg-card/50">
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold text-lg">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-purple-500 text-white">
              <Video className="h-4 w-4" />
            </div>
            <span className="gradient-text-warm font-bold">AI Video Studio</span>
          </Link>

          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {[{ l: "模板市场", h: "/templates" }, { l: "创作中心", h: "/create" }, { l: "积分购买", h: "/pricing" }, { l: "用户协议", h: "/terms" }, { l: "隐私政策", h: "/privacy" }].map(x => (
              <Link key={x.h} href={x.h} className="text-sm text-muted-foreground hover:text-foreground transition-colors">{x.l}</Link>
            ))}
          </nav>

          <p className="text-sm text-muted-foreground flex items-center gap-1">
            Made with <Heart className="h-3 w-3 text-red-500 fill-red-500" /> by AI Video Studio
          </p>
        </div>
      </div>
    </footer>
  );
}
