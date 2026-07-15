"use client";

import Link from "next/link";
import { ImageIcon, Video } from "lucide-react";
import { cn } from "@/lib/utils";

export function CreateModeTabs({ active }: { active: "video" | "image" }) {
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1 mb-6">
      <Link
        href="/create"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-all",
          active === "video"
            ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
        )}
      >
        <Video className="h-4 w-4" />
        视频创作
      </Link>
      <Link
        href="/create/image"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-all",
          active === "image"
            ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
            : "text-muted-foreground hover:text-foreground hover:bg-white/5"
        )}
      >
        <ImageIcon className="h-4 w-4" />
        图片创作
      </Link>
    </div>
  );
}
