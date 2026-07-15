"use client";

import Link from "next/link";
import { ImageIcon, Video } from "lucide-react";
import { cn } from "@/lib/utils";

export function CreateModeTabs({ active }: { active: "video" | "image" }) {
  return (
    <div className="inline-flex rounded-lg bg-white/[0.04] p-0.5">
      <Link
        href="/create"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
          active === "video"
            ? "bg-white/[0.1] text-white shadow-sm"
            : "text-white/40 hover:text-white/70"
        )}
      >
        <Video className="h-3.5 w-3.5" />
        视频
      </Link>
      <Link
        href="/create/image"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition",
          active === "image"
            ? "bg-white/[0.1] text-white shadow-sm"
            : "text-white/40 hover:text-white/70"
        )}
      >
        <ImageIcon className="h-3.5 w-3.5" />
        图片
      </Link>
    </div>
  );
}
