"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PayDialog, type PayProduct } from "@/components/billing/pay-dialog";

type Product = {
  id: string;
  name: string;
  price: number;
  creditsAmount: number;
  bonusCredits: number;
  type: string;
  planKey: string | null;
  durationDays: number | null;
};

type Period = "month" | "quarter" | "year";

const PERIOD_DAYS: Record<Period, number> = {
  month: 30,
  quarter: 90,
  year: 365,
};

const PERIOD_LABELS: { id: Period; label: string; tip?: string }[] = [
  { id: "month", label: "月度" },
  { id: "quarter", label: "季度", tip: "额外赠分" },
  { id: "year", label: "包年", tip: "最划算" },
];

const PLAN_COLS = [
  {
    key: "starter",
    title: "入门体验版",
    blurb: "低门槛体验，先跑通创作链路",
    baseFeatures: ["标准队列 · 模板可用"],
    ctaVariant: "outline" as const,
  },
  {
    key: "standard",
    title: "标准版",
    blurb: "日常创作主力，灵活配额",
    baseFeatures: ["优先队列 · 会员充值 9 折"],
    ctaVariant: "brand" as const,
    popular: true,
  },
  {
    key: "pro",
    title: "专业版",
    blurb: "团队高产首选",
    baseFeatures: ["批量任务 · 会员充值 8 折"],
    ctaVariant: "amber" as const,
  },
  {
    key: "enterprise",
    title: "企业定制",
    blurb: "按需报价",
    baseFeatures: ["无限额度", "私有化部署", "专属客户成功"],
    ctaVariant: "outline" as const,
    contact: true,
  },
];

/** 默认成片单价（与 video-credits 一致：15s·480P·2.0） */
const DEFAULT_VIDEO_CREDITS = 24;
const MINI_VIDEO_CREDITS = 12;

function estimateVideos(totalCredits: number, perVideo: number) {
  return Math.floor(totalCredits / perVideo);
}

function formatYuan(fen: number) {
  return (fen / 100).toFixed(fen % 100 === 0 ? 0 : 2);
}

function durationTip(days: number | null) {
  if (!days) return "";
  if (days <= 31) return "有效期 30 天";
  if (days <= 100) return "有效期 90 天";
  return "有效期 365 天";
}

export default function PricingPlansPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>("month");
  const [products, setProducts] = useState<Product[]>([]);
  const [payProduct, setPayProduct] = useState<PayProduct | null>(null);
  const [payOpen, setPayOpen] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/orders/products?type=subscription");
    const json = await res.json();
    setProducts(json.data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byPlan = useMemo(() => {
    const days = PERIOD_DAYS[period];
    const map: Record<string, Product | undefined> = {};
    for (const p of products) {
      if (p.planKey && p.durationDays === days) {
        map[p.planKey] = p;
      }
    }
    return map;
  }, [products, period]);

  function handleCta(col: (typeof PLAN_COLS)[number]) {
    if (col.contact) {
      window.location.href = "mailto:support@aivideo.studio";
      return;
    }
    if (status !== "authenticated" || !session?.user) {
      router.push("/login?callbackUrl=/pricing");
      return;
    }
    const p = byPlan[col.key];
    if (!p) return;
    setPayProduct({
      id: p.id,
      name: p.name,
      price: p.price,
      creditsAmount: p.creditsAmount,
      bonusCredits: p.bonusCredits,
      type: p.type,
    });
    setPayOpen(true);
  }

  return (
    <div>
      <div className="mb-8 text-center">
        <h2 className="text-xl font-semibold text-white md:text-2xl">
          选择最适合你的创作节奏
        </h2>
        <p className="mt-2 text-sm text-white/45">
          订阅即送积分，到期可续期；条数按默认成片 24 积分估算（15s·480P·2.0），以实际扣分为准
        </p>

        <div className="mt-6 inline-flex rounded-full border border-white/10 bg-white/5 p-1">
          {PERIOD_LABELS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={cn(
                "relative rounded-full px-4 py-2 text-sm transition",
                period === p.id
                  ? "bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] font-semibold text-[#0c0c0e]"
                  : "text-white/55 hover:text-white"
              )}
            >
              {p.label}
              {p.tip && period !== p.id && (
                <span className="ml-1 text-[10px] text-[var(--brand-g1)]">
                  {p.tip}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLAN_COLS.map((col) => {
          const product = byPlan[col.key];
          return (
            <div
              key={col.key}
              className={cn(
                "relative flex flex-col rounded-2xl border p-6 transition",
                col.popular
                  ? "border-[var(--brand-g1)]/50 bg-white/[0.04] ring-1 ring-[var(--brand-g1)]/20"
                  : "border-white/8 bg-white/[0.02] hover:border-white/15"
              )}
            >
              {col.popular && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-[var(--brand-g1)] to-[var(--brand-g2)] px-3 py-0.5 text-xs font-semibold text-[#0c0c0e]">
                  推荐
                </span>
              )}
              <h3 className="mb-1 text-lg font-semibold text-white">
                {col.title}
              </h3>
              {"blurb" in col && col.blurb && (
                <p className="mb-4 text-xs text-white/40">{col.blurb}</p>
              )}

              {col.contact ? (
                <div className="mb-6">
                  <div className="text-3xl font-bold text-white">定制</div>
                  <p className="mt-2 text-xs text-white/40">按需报价</p>
                </div>
              ) : product ? (
                <div className="mb-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-white">
                      ¥{formatYuan(product.price)}
                    </span>
                    <span className="text-sm text-white/40">
                      /{period === "month" ? "月" : period === "quarter" ? "季" : "年"}
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-sm text-[var(--brand-g1)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {product.creditsAmount + (product.bonusCredits || 0)} 积分
                    {product.bonusCredits > 0 && (
                      <span className="text-xs text-white/40">
                        （含赠 {product.bonusCredits}）
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-white/40">
                    {durationTip(product.durationDays)} · 一次发放
                  </p>
                </div>
              ) : (
                <div className="mb-6 text-sm text-white/40">加载中…</div>
              )}

              <ul className="mb-8 flex-1 space-y-2.5">
                {(col.contact
                  ? col.baseFeatures
                  : [
                      product
                        ? `约 ${estimateVideos(product.creditsAmount + (product.bonusCredits || 0), DEFAULT_VIDEO_CREDITS)} 条默认成片（15s·480P·2.0）`
                        : "默认成片条数随积分估算",
                      product
                        ? `Mini 约 ${estimateVideos(product.creditsAmount + (product.bonusCredits || 0), MINI_VIDEO_CREDITS)} 条`
                        : "Mini 条数随积分估算",
                      ...col.baseFeatures,
                    ]
                ).map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2 text-sm text-white/55"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    {f}
                  </li>
                ))}
              </ul>

              <Button
                variant={col.ctaVariant === "outline" ? "outline" : "default"}
                className={cn(
                  "w-full border-0",
                  col.ctaVariant === "brand" && "btn-brand",
                  col.ctaVariant === "amber" &&
                    "bg-gradient-to-r from-amber-500 to-orange-500 text-[#0c0c0e] hover:brightness-105",
                  col.ctaVariant === "outline" &&
                    "border border-white/15 bg-transparent text-white hover:bg-white/5"
                )}
                onClick={() => handleCta(col)}
                disabled={!col.contact && !product}
              >
                {col.contact
                  ? "联系销售"
                  : status === "authenticated"
                    ? "立即订阅"
                    : "登录后订阅"}
              </Button>
            </div>
          );
        })}
      </div>

      <PayDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        product={payProduct}
        onSuccess={load}
      />
    </div>
  );
}
