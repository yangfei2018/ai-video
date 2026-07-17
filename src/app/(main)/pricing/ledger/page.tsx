"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { CalendarCheck, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tx = {
  id: string;
  source: string;
  amount: number;
  type: string;
  createdAt: string;
};

type Summary = {
  balance: number;
  earnedSubscription: number;
  earnedTopup: number;
  earnedGift: number;
  planLabel: string;
  planKey: string;
};

type Kind = "all" | "earn" | "spend";

export default function LedgerPage() {
  const { status } = useSession();
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [txs, setTxs] = useState<Tx[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/pricing/ledger");
      return;
    }
    if (status !== "authenticated") return;

    setLoading(true);
    try {
      const params = new URLSearchParams({ kind });
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/user/credits?${params}`);
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "加载失败");
        return;
      }
      setTxs(json.data?.transactions || []);
      setSummary(json.data?.summary || null);
    } finally {
      setLoading(false);
    }
  }, [status, kind, from, to, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCheckin() {
    setChecking(true);
    try {
      const res = await fetch("/api/user/checkin", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "签到失败");
        return;
      }
      toast.success(`签到成功，+${json.credits} 积分`);
      load();
    } finally {
      setChecking(false);
    }
  }

  const kinds: { id: Kind; label: string }[] = [
    { id: "all", label: "全部" },
    { id: "spend", label: "消耗" },
    { id: "earn", label: "获得" },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white md:text-2xl">
            积分明细
          </h2>
          <p className="mt-1 text-sm text-white/45">查看积分来源与消耗记录</p>
        </div>
        <Button
          className="btn-brand gap-1.5 border-0"
          disabled={checking || status !== "authenticated"}
          onClick={handleCheckin}
        >
          <CalendarCheck className="h-4 w-4" />
          {checking ? "签到中…" : "每日签到 +5"}
        </Button>
      </div>

      {/* 摘要卡 */}
      <div className="mb-8 grid grid-cols-1 gap-4 rounded-2xl border border-white/8 bg-white/[0.03] p-6 md:grid-cols-3">
        <div>
          <p className="text-xs text-white/40">剩余积分</p>
          <p className="mt-1 text-4xl font-bold tabular-nums text-[var(--brand-g1)]">
            {summary?.balance ?? "—"}
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-sm">
          <div>
            <p className="text-white/40">订阅获得</p>
            <p className="mt-1 font-semibold tabular-nums text-white">
              {summary?.earnedSubscription ?? 0}
            </p>
          </div>
          <div>
            <p className="text-white/40">充值获得</p>
            <p className="mt-1 font-semibold tabular-nums text-white">
              {summary?.earnedTopup ?? 0}
            </p>
          </div>
          <div>
            <p className="text-white/40">赠送获得</p>
            <p className="mt-1 font-semibold tabular-nums text-white">
              {summary?.earnedGift ?? 0}
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 md:justify-end">
          <div className="text-right">
            <p className="text-xs text-white/40">当前套餐</p>
            <p className="mt-1 font-medium text-white">
              {summary?.planLabel ?? "免费版"}
            </p>
          </div>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-g1)]/40 px-3 py-1.5 text-xs text-[var(--brand-g1)] transition hover:bg-[var(--brand-g1)]/10"
          >
            升级套餐
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 筛选 */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-lg border border-white/10 bg-white/5 p-0.5">
          {kinds.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setKind(k.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm transition",
                kind === k.id
                  ? "bg-white/10 text-white"
                  : "text-white/45 hover:text-white/70"
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white/80 outline-none focus:border-[var(--brand-g1)]/40"
        />
        <span className="text-white/30">至</span>
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white/80 outline-none focus:border-[var(--brand-g1)]/40"
        />
      </div>

      {/* 表格 */}
      <div className="overflow-x-auto rounded-xl border border-white/8">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/8 bg-white/[0.03] text-white/40">
              <th className="px-4 py-3 font-medium">记录</th>
              <th className="px-4 py-3 font-medium">时间</th>
              <th className="px-4 py-3 text-right font-medium">积分</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((t) => (
              <tr
                key={t.id}
                className="border-b border-white/5 last:border-0"
              >
                <td className="px-4 py-3 text-white/80">{t.source}</td>
                <td className="px-4 py-3 text-white/40 tabular-nums">
                  {new Date(t.createdAt).toLocaleString("zh-CN")}
                </td>
                <td
                  className={cn(
                    "px-4 py-3 text-right font-medium tabular-nums",
                    t.amount > 0
                      ? "text-emerald-400"
                      : t.amount < 0
                        ? "text-red-400"
                        : "text-white/60"
                  )}
                >
                  {t.amount > 0 ? `+${t.amount}` : t.amount}
                </td>
              </tr>
            ))}
            {!loading && txs.length === 0 && (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-16 text-center text-white/40"
                >
                  暂无数据
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-16 text-center text-white/40"
                >
                  加载中…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
