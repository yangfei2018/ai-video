"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "订阅计划", href: "/pricing" },
  { label: "积分充值", href: "/pricing/topup" },
  { label: "积分明细", href: "/pricing/ledger" },
  { label: "付费记录", href: "/pricing/orders" },
];

export function BillingNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap gap-1 border-b border-white/10 pb-0">
      {TABS.map((tab) => {
        const active =
          tab.href === "/pricing"
            ? pathname === "/pricing"
            : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "relative px-4 py-3 text-sm font-medium transition-colors",
              active ? "text-white" : "text-white/45 hover:text-white/75"
            )}
          >
            {tab.label}
            {active && (
              <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[var(--brand-g1)]" />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
