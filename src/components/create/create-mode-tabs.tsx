"use client";

import Link from "next/link";
import { ImageIcon, Video } from "lucide-react";
import { cn } from "@/lib/utils";

export function CreateModeTabs({ active }: { active: "video" | "image" }) {
  return (
    <div className="inline-flex rounded-full bg-[rgba(221,234,248,0.08)] p-0.5">
      <Link
        href="/create"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition",
          active === "video"
            ? "border border-[#212225] bg-[#0c0c0e] font-medium text-[#edeef0]"
            : "text-[#b0b4ba] hover:text-[#edeef0]"
        )}
      >
        <Video className="h-3.5 w-3.5" />
        视频创作
      </Link>
      <Link
        href="/create/image"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs transition",
          active === "image"
            ? "border border-[#212225] bg-[#0c0c0e] font-medium text-[#edeef0]"
            : "text-[#b0b4ba] hover:text-[#edeef0]"
        )}
      >
        <ImageIcon className="h-3.5 w-3.5" />
        图片创作
      </Link>
    </div>
  );
}
