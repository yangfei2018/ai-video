/**
 * 开发模式：全局内存用户 / 积分 / 订单，无需本地数据库。
 * 用 globalThis 防止 Next.js HMR 清空数据。
 */
import { getCatalogProduct, type ProductCatalogItem } from "./product-catalog";

export interface DevTx {
  id: string;
  userId: string;
  type: string;
  amount: number;
  source: string;
  referenceId?: string | null;
  createdAt: Date;
}

export interface DevOrder {
  id: string;
  userId: string;
  productId: string;
  amount: number;
  status: string;
  paymentMethod: string | null;
  transactionId: string | null;
  paidAt: Date | null;
  createdAt: Date;
  product: ProductCatalogItem | null;
}

export interface DevUser {
  id: string;
  phone?: string | null;
  email?: string | null;
  password?: string | null;
  name?: string | null;
  role: string;
  credits: number;
  totalEarned: number;
  totalSpent: number;
  planKey: string;
  planExpiresAt: Date | null;
  inviteCode: string;
  removeAiWatermark: boolean;
  createdAt: Date;
}

const g = globalThis as unknown as {
  __devUsers?: DevUser[];
  __devTxs?: DevTx[];
  __devOrders?: DevOrder[];
};

if (!g.__devUsers) g.__devUsers = [];
if (!g.__devTxs) g.__devTxs = [];
if (!g.__devOrders) g.__devOrders = [];

const users = g.__devUsers;
const txs = g.__devTxs;
const orders = g.__devOrders;

/** 与 auth 一致：开发环境默认走内存，无需 PostgreSQL */
export function useDevDataStore() {
  return process.env.NODE_ENV === "development";
}

export function findDevUser(phone?: string | null, email?: string | null): DevUser | undefined {
  if (phone) return users.find((u) => u.phone === phone);
  if (email) return users.find((u) => u.email === email);
  return undefined;
}

export function findDevUserById(id: string): DevUser | undefined {
  return users.find((u) => u.id === id);
}

function makeInviteCode() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

export function createDevUser(data: {
  phone?: string | null;
  email?: string | null;
  password?: string | null;
  name?: string | null;
}): DevUser {
  const user: DevUser = {
    id: `dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...data,
    role: "user",
    credits: 20,
    totalEarned: 20,
    totalSpent: 0,
    planKey: "free",
    planExpiresAt: null,
    inviteCode: makeInviteCode(),
    removeAiWatermark: false,
    createdAt: new Date(),
  };
  users.push(user);
  txs.push({
    id: `dtx_${Date.now()}`,
    userId: user.id,
    type: "earn",
    amount: 20,
    source: "注册赠送",
    createdAt: new Date(),
  });
  console.log(`[用户] 已注册: ${user.email || user.phone} | 共 ${users.length} 个用户`);
  return user;
}

export function updateDevUser(
  id: string,
  patch: Partial<Pick<DevUser, "name" | "removeAiWatermark" | "planKey" | "planExpiresAt" | "credits" | "totalEarned" | "totalSpent">>
) {
  const u = findDevUserById(id);
  if (!u) return null;
  Object.assign(u, patch);
  return u;
}

export function addDevCredits(
  userId: string,
  amount: number,
  source: string,
  referenceId?: string | null
) {
  const u = findDevUserById(userId);
  if (!u) return null;
  u.credits += amount;
  if (amount > 0) u.totalEarned += amount;
  else u.totalSpent += Math.abs(amount);
  const tx: DevTx = {
    id: `dtx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId,
    type: amount >= 0 ? "earn" : "spend",
    amount,
    source,
    referenceId: referenceId || null,
    createdAt: new Date(),
  };
  txs.unshift(tx);
  return { user: u, tx };
}

export function listDevTxs(
  userId: string,
  opts: { kind?: string; from?: string; to?: string; page?: number; pageSize?: number } = {}
) {
  let list = txs.filter((t) => t.userId === userId);
  if (opts.kind === "spend") list = list.filter((t) => t.amount < 0 || t.type === "spend");
  if (opts.kind === "earn") list = list.filter((t) => t.amount > 0 || t.type === "earn" || t.type === "refund");
  if (opts.from) {
    const from = new Date(opts.from);
    list = list.filter((t) => t.createdAt >= from);
  }
  if (opts.to) {
    const end = new Date(opts.to);
    end.setHours(23, 59, 59, 999);
    list = list.filter((t) => t.createdAt <= end);
  }
  list = [...list].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const page = opts.page || 1;
  const pageSize = opts.pageSize || 50;
  return list.slice((page - 1) * pageSize, page * pageSize);
}

export function allDevEarnTxs(userId: string) {
  return txs.filter((t) => t.userId === userId && t.amount > 0);
}

export function hasDevCheckinToday(userId: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return txs.some(
    (t) =>
      t.userId === userId &&
      t.source === "每日签到奖励" &&
      t.createdAt >= start
  );
}

export function createDevOrder(opts: {
  userId: string;
  productId: string;
  amount: number;
  paymentMethod: string;
}) {
  const product = getCatalogProduct(opts.productId) || null;
  const order: DevOrder = {
    id: `dord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    userId: opts.userId,
    productId: opts.productId,
    amount: opts.amount,
    status: "pending",
    paymentMethod: opts.paymentMethod,
    transactionId: null,
    paidAt: null,
    createdAt: new Date(),
    product,
  };
  orders.unshift(order);
  return order;
}

export function findDevOrder(id: string, userId?: string) {
  const o = orders.find((x) => x.id === id);
  if (!o) return undefined;
  if (userId && o.userId !== userId) return undefined;
  return o;
}

export function listDevOrders(
  userId: string,
  opts: { type?: string; status?: string } = {}
) {
  return orders.filter((o) => {
    if (o.userId !== userId) return false;
    if (opts.status && o.status !== opts.status) return false;
    if (opts.type === "credits" || opts.type === "subscription") {
      if (o.product?.type !== opts.type) return false;
    }
    return true;
  });
}

export function completeDevOrder(orderId: string, transactionId: string) {
  const order = findDevOrder(orderId);
  if (!order || order.status === "completed") return order;

  const product = order.product || getCatalogProduct(order.productId) || null;
  const creditsAmount =
    (product?.creditsAmount || 0) + (product?.bonusCredits || 0);
  const isSubscription = product?.type === "subscription";
  const source = isSubscription ? "会员订阅" : "积分充值";

  order.status = "completed";
  order.transactionId = transactionId;
  order.paidAt = new Date();

  if (creditsAmount > 0) {
    addDevCredits(order.userId, creditsAmount, source, orderId);
  }

  if (isSubscription && product?.planKey) {
    const u = findDevUserById(order.userId);
    if (u) {
      const now = new Date();
      const durationDays = product.durationDays ?? 30;
      const base =
        u.planExpiresAt && u.planExpiresAt > now ? u.planExpiresAt : now;
      const planExpiresAt = new Date(base);
      planExpiresAt.setDate(planExpiresAt.getDate() + durationDays);
      u.planKey = product.planKey;
      u.planExpiresAt = planExpiresAt;
    }
  }

  return order;
}
