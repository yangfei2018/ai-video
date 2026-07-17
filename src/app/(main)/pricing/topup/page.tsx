"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Gift, Star } from "lucide-react";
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
};

function formatYuan(fen: number) {
  return (fen / 100).toFixed(fen % 100 === 0 ? 0 : 2);
}

export default function TopupPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payProduct, setPayProduct] = useState<PayProduct | null>(null);
  const [payOpen, setPayOpen] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/orders/products?type=credits");
    const json = await res.json();
    const list: Product[] = json.data || [];
    setProducts(list);
    if (list.length && !selectedId) setSelectedId(list[0].id);
  }, [selectedId]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openPay(p: Product) {
    if (status !== "authenticated" || !session?.user) {
      router.push("/login?callbackUrl=/pricing/topup");
      return;
    }
    setSelectedId(p.id);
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
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-white md:text-2xl">
          积分充值
        </h2>
        <p className="mt-2 text-sm text-[var(--brand-g1)]">
          标准会员专享 9 折、专业会员专享 8 折
        </p>
        <p className="mt-1 text-sm text-white/45">
          积分不可提现或转让，充值积分后有效期 1 年
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {products.map((p) => {
          const total = p.creditsAmount + (p.bonusCredits || 0);
          const selected = selectedId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={cn(
                "relative flex flex-col items-start rounded-2xl border p-5 text-left transition",
                selected
                  ? "border-[var(--brand-g1)] bg-[var(--brand-g1)]/5 ring-1 ring-[var(--brand-g1)]/30"
                  : "border-white/8 bg-white/[0.02] hover:border-white/15"
              )}
            >
              {p.bonusCredits > 0 && (
                <span className="absolute -top-2 right-3 flex items-center gap-0.5 rounded-full bg-amber-500/90 px-2 py-0.5 text-[10px] font-semibold text-[#0c0c0e]">
                  <Gift className="h-3 w-3" />
                  赠 {p.bonusCredits}
                </span>
              )}
              <div className="mb-3 flex items-center gap-1.5 text-[var(--brand-g1)]">
                <Star className="h-4 w-4 fill-current" />
                <span className="text-2xl font-bold tabular-nums text-white">
                  {total}
                </span>
                <span className="text-sm text-white/45">积分</span>
              </div>
              {p.bonusCredits > 0 && (
                <p className="mb-2 text-xs text-white/40">
                  {p.creditsAmount} + 赠 {p.bonusCredits}
                </p>
              )}
              <div className="mt-auto flex w-full items-center justify-between gap-2 pt-2">
                <span className="text-lg font-semibold text-white">
                  ¥{formatYuan(p.price)}
                </span>
                <Button
                  size="sm"
                  className="btn-brand border-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPay(p);
                  }}
                >
                  购买
                </Button>
              </div>
            </button>
          );
        })}
      </div>

      {products.length === 0 && (
        <p className="py-16 text-center text-sm text-white/40">暂无充值商品</p>
      )}

      <PayDialog
        open={payOpen}
        onOpenChange={setPayOpen}
        product={payProduct}
        onSuccess={load}
      />
    </div>
  );
}
