/**
 * 商品目录（前后端 / 种子脚本共用）。
 * 开发环境无数据库时也直接用这份静态数据。
 *
 * 订阅方案 A（对照沃创，季/年约 9 折 + 赠分）：
 * - 月度：99/299/699 ↔ 150/550/1300
 * - 季度/包年：总积分 = creditsAmount + bonusCredits（页面展示「含赠」）
 * - 默认成片参考：15s·480P·2.0 = 24 积分/条
 * price 单位：分
 */
export type ProductCatalogItem = {
  id: string;
  name: string;
  description?: string;
  creditsAmount: number;
  bonusCredits: number;
  price: number;
  originalPrice?: number;
  type: "credits" | "subscription";
  planKey?: string | null;
  durationDays?: number | null;
  sortOrder: number;
  isActive: boolean;
};

/** 稳定 id，便于开发环境下单引用 */
export const PRODUCT_CATALOG: ProductCatalogItem[] = [
  // —— 积分充值（面值约 1 元/积分，引导走订阅）——
  { id: "pkg_50", name: "50积分", creditsAmount: 50, bonusCredits: 0, price: 5000, type: "credits", sortOrder: 1, isActive: true },
  { id: "pkg_100", name: "100积分", creditsAmount: 100, bonusCredits: 0, price: 10000, type: "credits", sortOrder: 2, isActive: true },
  { id: "pkg_310", name: "310积分", creditsAmount: 300, bonusCredits: 10, price: 30000, type: "credits", sortOrder: 3, isActive: true },
  { id: "pkg_630", name: "630积分", creditsAmount: 600, bonusCredits: 30, price: 60000, type: "credits", sortOrder: 4, isActive: true },
  { id: "pkg_1050", name: "1050积分", creditsAmount: 1000, bonusCredits: 50, price: 100000, type: "credits", sortOrder: 5, isActive: true },
  { id: "pkg_2200", name: "2200积分", creditsAmount: 2000, bonusCredits: 200, price: 200000, type: "credits", sortOrder: 6, isActive: true },

  // —— 订阅 · 入门 ——
  {
    id: "sub_starter_m",
    name: "入门体验版 · 月度",
    description: "低门槛体验；约可生成 6 条默认成片（15s·480P·2.0）",
    creditsAmount: 150,
    bonusCredits: 0,
    price: 9900,
    type: "subscription",
    planKey: "starter",
    durationDays: 30,
    sortOrder: 10,
    isActive: true,
  },
  {
    id: "sub_starter_q",
    name: "入门体验版 · 季度",
    description: "500 积分（含赠 50）；约可生成 20 条默认成片",
    creditsAmount: 450,
    bonusCredits: 50,
    price: 24900,
    type: "subscription",
    planKey: "starter",
    durationDays: 90,
    sortOrder: 11,
    isActive: true,
  },
  {
    id: "sub_starter_y",
    name: "入门体验版 · 包年",
    description: "2200 积分（含赠 200）；约可生成 91 条默认成片",
    creditsAmount: 2000,
    bonusCredits: 200,
    price: 89900,
    type: "subscription",
    planKey: "starter",
    durationDays: 365,
    sortOrder: 12,
    isActive: true,
  },

  // —— 订阅 · 标准 ——
  {
    id: "sub_standard_m",
    name: "标准版 · 月度",
    description: "日常创作主力；约可生成 22 条默认成片",
    creditsAmount: 550,
    bonusCredits: 0,
    price: 29900,
    type: "subscription",
    planKey: "standard",
    durationDays: 30,
    sortOrder: 20,
    isActive: true,
  },
  {
    id: "sub_standard_q",
    name: "标准版 · 季度",
    description: "1800 积分（含赠 150）；约可生成 75 条默认成片",
    creditsAmount: 1650,
    bonusCredits: 150,
    price: 79900,
    type: "subscription",
    planKey: "standard",
    durationDays: 90,
    sortOrder: 21,
    isActive: true,
  },
  {
    id: "sub_standard_y",
    name: "标准版 · 包年",
    description: "7500 积分（含赠 900）；约可生成 312 条默认成片",
    creditsAmount: 6600,
    bonusCredits: 900,
    price: 319900,
    type: "subscription",
    planKey: "standard",
    durationDays: 365,
    sortOrder: 22,
    isActive: true,
  },

  // —— 订阅 · 专业 ——
  {
    id: "sub_pro_m",
    name: "专业版 · 月度",
    description: "团队高产；约可生成 54 条默认成片",
    creditsAmount: 1300,
    bonusCredits: 0,
    price: 69900,
    type: "subscription",
    planKey: "pro",
    durationDays: 30,
    sortOrder: 30,
    isActive: true,
  },
  {
    id: "sub_pro_q",
    name: "专业版 · 季度",
    description: "4200 积分（含赠 300）；约可生成 175 条默认成片",
    creditsAmount: 3900,
    bonusCredits: 300,
    price: 189900,
    type: "subscription",
    planKey: "pro",
    durationDays: 90,
    sortOrder: 31,
    isActive: true,
  },
  {
    id: "sub_pro_y",
    name: "专业版 · 包年",
    description: "18000 积分（含赠 2400）；约可生成 750 条默认成片",
    creditsAmount: 15600,
    bonusCredits: 2400,
    price: 749900,
    type: "subscription",
    planKey: "pro",
    durationDays: 365,
    sortOrder: 32,
    isActive: true,
  },
];

export function listCatalog(type?: string | null) {
  return PRODUCT_CATALOG.filter(
    (p) =>
      p.isActive &&
      (type !== "credits" && type !== "subscription" ? true : p.type === type)
  ).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getCatalogProduct(id: string) {
  return PRODUCT_CATALOG.find((p) => p.id === id);
}
