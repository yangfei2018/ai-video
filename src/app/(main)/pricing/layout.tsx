import { BillingNav } from "@/components/billing/billing-nav";

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#0c0c0e]">
      <div className="container mx-auto max-w-6xl px-4 pt-8 pb-16">
        <div className="mb-2">
          <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
            计费中心
          </h1>
          <p className="mt-1 text-sm text-white/45">
            订阅计划、积分充值与消费记录
          </p>
        </div>
        <BillingNav />
        <div className="pt-8">{children}</div>
      </div>
    </div>
  );
}
