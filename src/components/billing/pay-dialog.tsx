"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PayProduct = {
  id: string;
  name: string;
  price: number;
  creditsAmount: number;
  bonusCredits?: number;
  type: string;
};

type PaymentMethod = "wechat" | "alipay" | "mock";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: PayProduct | null;
  onSuccess?: () => void;
};

function allowMock() {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.NEXT_PUBLIC_ALLOW_MOCK_PAY === "true"
  );
}

function formatYuan(fen: number) {
  return (fen / 100).toFixed(fen % 100 === 0 ? 0 : 2);
}

export function PayDialog({ open, onOpenChange, product, onSuccess }: Props) {
  const [method, setMethod] = useState<PaymentMethod>(
    allowMock() ? "mock" : "wechat"
  );
  const [loading, setLoading] = useState(false);
  const [codeUrl, setCodeUrl] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPoll = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setPolling(false);
  }, []);

  useEffect(() => {
    if (!open) {
      stopPoll();
      setCodeUrl(null);
      setLoading(false);
      setMethod(allowMock() ? "mock" : "wechat");
    }
  }, [open, stopPoll]);

  useEffect(() => () => stopPoll(), [stopPoll]);

  const startPoll = useCallback(
    (orderId: string) => {
      setPolling(true);
      pollRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/orders/${orderId}`);
          const json = await res.json();
          const status = json.data?.status;
          if (status === "completed") {
            stopPoll();
            toast.success("支付成功，积分已到账");
            onSuccess?.();
            onOpenChange(false);
          } else if (status === "failed") {
            stopPoll();
            toast.error("支付失败");
          }
        } catch {
          /* ignore transient poll errors */
        }
      }, 2000);
    },
    [onOpenChange, onSuccess, stopPoll]
  );

  async function handlePay() {
    if (!product) return;
    setLoading(true);
    setCodeUrl(null);
    try {
      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          paymentMethod: method,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "创建订单失败");
        return;
      }

      if (json.mock || json.status === "completed") {
        toast.success("支付成功，积分已到账");
        onSuccess?.();
        onOpenChange(false);
        return;
      }

      if (method === "wechat" && json.codeUrl) {
        setCodeUrl(json.codeUrl);
        startPoll(json.orderId);
        return;
      }

      if (method === "alipay" && json.payUrl) {
        window.open(json.payUrl, "_blank");
        startPoll(json.orderId);
        return;
      }

      toast.error("未获取到支付信息");
    } catch {
      toast.error("网络错误，请重试");
    } finally {
      setLoading(false);
    }
  }

  if (!product) return null;

  const totalCredits =
    (product.creditsAmount || 0) + (product.bonusCredits || 0);

  const methods: { id: PaymentMethod; label: string; show: boolean }[] = [
    { id: "wechat", label: "微信支付", show: true },
    { id: "alipay", label: "支付宝", show: true },
    { id: "mock", label: "模拟支付", show: allowMock() },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border-white/10 bg-[#16161a] text-[#edeef0]">
        <DialogHeader>
          <DialogTitle>确认支付</DialogTitle>
          <DialogDescription className="text-white/50">
            {product.name} · ¥{formatYuan(product.price)}
            {totalCredits > 0 ? ` · ${totalCredits} 积分` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <p className="text-xs text-white/40">选择支付方式</p>
          <div className="grid grid-cols-3 gap-2">
            {methods
              .filter((m) => m.show)
              .map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMethod(m.id);
                    setCodeUrl(null);
                    stopPoll();
                  }}
                  className={cn(
                    "rounded-lg border px-3 py-2.5 text-sm transition",
                    method === m.id
                      ? "border-[var(--brand-g1)] bg-[var(--brand-g1)]/10 text-white"
                      : "border-white/10 text-white/60 hover:border-white/20"
                  )}
                >
                  {m.label}
                </button>
              ))}
          </div>
        </div>

        {codeUrl && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/5 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(codeUrl)}`}
              alt="微信支付二维码"
              width={200}
              height={200}
              className="rounded-lg bg-white p-2"
            />
            <p className="text-xs text-white/50">
              {polling ? "请使用微信扫码支付，正在等待结果…" : "请扫码支付"}
            </p>
          </div>
        )}

        {polling && method === "alipay" && (
          <p className="text-center text-xs text-white/50">
            已打开支付宝页面，正在等待支付结果…
          </p>
        )}

        {!codeUrl && (
          <Button
            className="btn-brand w-full border-0"
            disabled={loading || polling}
            onClick={handlePay}
          >
            {loading ? "处理中…" : `支付 ¥${formatYuan(product.price)}`}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
