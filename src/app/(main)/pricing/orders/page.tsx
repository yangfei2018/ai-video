"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type OrderRow = {
  id: string;
  amount: number;
  status: string;
  paymentMethod: string | null;
  paidAt: string | null;
  createdAt: string;
  product: {
    name: string;
    creditsAmount: number;
    bonusCredits?: number;
    type: string;
    planKey: string | null;
    durationDays: number | null;
  } | null;
};

type FilterType = "all" | "subscription" | "credits";

const STATUS_LABEL: Record<string, string> = {
  pending: "待支付",
  completed: "已完成",
  failed: "失败",
};

const METHOD_LABEL: Record<string, string> = {
  wechat: "微信",
  alipay: "支付宝",
  mock: "模拟支付",
};

function formatYuan(fen: number) {
  return `¥${(fen / 100).toFixed(2)}`;
}

function addDays(iso: string, days: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d;
}

export default function OrdersPage() {
  const { status } = useSession();
  const router = useRouter();
  const [type, setType] = useState<FilterType>("all");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/pricing/orders");
      return;
    }
    if (status !== "authenticated") return;

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (type !== "all") params.set("type", type);
      const res = await fetch(`/api/orders?${params}`);
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "加载失败");
        return;
      }
      setOrders(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [status, type, router]);

  useEffect(() => {
    load();
  }, [load]);

  const filters: { id: FilterType; label: string }[] = [
    { id: "all", label: "全部" },
    { id: "subscription", label: "会员订阅" },
    { id: "credits", label: "积分充值" },
  ];

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white md:text-2xl">
          付费记录
        </h2>
        <p className="mt-1 text-sm text-white/45">订阅与充值订单历史</p>
      </div>

      <div className="mb-4 inline-flex rounded-lg border border-white/10 bg-white/5 p-0.5">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setType(f.id)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition",
              type === f.id
                ? "bg-white/10 text-white"
                : "text-white/45 hover:text-white/70"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/8">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-white/8 bg-white/[0.03] text-white/40">
              <th className="px-3 py-3 font-medium">订单编号</th>
              <th className="px-3 py-3 font-medium">订单时间</th>
              <th className="px-3 py-3 font-medium">类型</th>
              <th className="px-3 py-3 font-medium">详情</th>
              <th className="px-3 py-3 font-medium">实付</th>
              <th className="px-3 py-3 font-medium">支付渠道</th>
              <th className="px-3 py-3 font-medium">状态</th>
              <th className="px-3 py-3 font-medium">生效/到期</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => {
              const isSub = o.product?.type === "subscription";
              let validity = "—";
              if (isSub && o.paidAt && o.product?.durationDays) {
                const start = new Date(o.paidAt);
                const end = addDays(o.paidAt, o.product.durationDays);
                validity = `${start.toLocaleDateString("zh-CN")} ~ ${end.toLocaleDateString("zh-CN")}`;
              } else if (o.paidAt) {
                validity = new Date(o.paidAt).toLocaleDateString("zh-CN");
              }

              return (
                <tr
                  key={o.id}
                  className="border-b border-white/5 last:border-0"
                >
                  <td className="px-3 py-3 font-mono text-xs text-white/60">
                    {o.id.slice(0, 12)}…
                  </td>
                  <td className="px-3 py-3 text-white/50 tabular-nums">
                    {new Date(o.createdAt).toLocaleString("zh-CN")}
                  </td>
                  <td className="px-3 py-3 text-white/70">
                    {isSub ? "会员订阅" : "积分充值"}
                  </td>
                  <td className="px-3 py-3 text-white/80">
                    {o.product?.name || "—"}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-white">
                    {formatYuan(o.amount)}
                  </td>
                  <td className="px-3 py-3 text-white/60">
                    {METHOD_LABEL[o.paymentMethod || ""] ||
                      o.paymentMethod ||
                      "—"}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs",
                        o.status === "completed" &&
                          "bg-emerald-500/15 text-emerald-400",
                        o.status === "pending" &&
                          "bg-amber-500/15 text-amber-400",
                        o.status === "failed" && "bg-red-500/15 text-red-400"
                      )}
                    >
                      {STATUS_LABEL[o.status] || o.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs text-white/50">{validity}</td>
                </tr>
              );
            })}
            {!loading && orders.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-16 text-center text-white/40"
                >
                  暂无数据
                </td>
              </tr>
            )}
            {loading && (
              <tr>
                <td
                  colSpan={8}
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
