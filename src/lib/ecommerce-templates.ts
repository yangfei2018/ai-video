/**
 * 电商精品模板库（Phase A 冷启动）
 * 模板 = 验证过的导演稿骨架 + 默认生成参数；用户换品名/卖点/图即可投稿。
 */

import type { EcommerceCategory, EcommerceHookType } from "@/lib/ai/ecommerce-director";

export interface BoutiqueTemplateDefaults {
  model: string;
  duration: number;
  resolution: string;
  aspectRatio: string;
}

export interface BoutiqueTemplate {
  id: string;
  title: string;
  description: string;
  category: EcommerceCategory;
  categoryLabel: string;
  videoType: string;
  hookType: EcommerceHookType;
  tags: string[];
  /** 含 {{productName}} {{sellingPoints}} 槽位的导演稿 */
  promptTemplate: string;
  defaults: BoutiqueTemplateDefaults;
}

const BASE_CONSTRAINTS = `【强制约束】全片主商品必须以图片1为准，外形颜色材质 logo 包装全程一致；禁止变形跑色、logo扭曲、多余道具、画面闪烁、手部畸形；禁止标题卡/贴纸字/价签/二维码；运镜以缓慢环绕平移推进为主；不编造不可见图中参数与虚假功效。`;

export const BOUTIQUE_TEMPLATES: BoutiqueTemplate[] = [
  {
    id: "bt-beauty-demo",
    title: "美妆 · 质地演示",
    description: "精华/面霜质地特写 + 三卖点 + 定格收尾",
    category: "beauty",
    categoryLabel: "美妆个护",
    videoType: "产品演示",
    hookType: "demo",
    tags: ["美妆", "质地", "15秒"],
    defaults: {
      model: "seedance-2.0",
      duration: 15,
      resolution: "720P",
      aspectRatio: "9:16",
    },
    promptTemplate: [
      "【成片目标】美妆产品演示；竖屏 9:16；约 15 秒；种草转化。",
      "【商品主体】必须以参考图「图片1」中的【{{productName}}】为准。可表达卖点：{{sellingPoints}}。",
      "【创意执行】干净梳妆台，柔和顶光。开场 1 秒见产品主体。",
      "【分镜导演稿】",
      "第 0–3 秒：镜头推近图片1中的{{productName}}，展示包装与质感。",
      "第 3–10 秒：依次可视化卖点（点涂/吸收/光泽），始终锁定图片1外观。",
      "第 10–15 秒：产品正面定格，轻微呼吸动效，稳定收尾。",
      "【画面纯净】无贴纸字无价签。",
      BASE_CONSTRAINTS,
    ].join("\n"),
  },
  {
    id: "bt-fashion-ugc",
    title: "服饰 · 真实种草",
    description: "上身氛围感 + 面料/版型卖点",
    category: "fashion",
    categoryLabel: "服饰穿搭",
    videoType: "真实种草",
    hookType: "ugc",
    tags: ["服饰", "种草", "UGC"],
    defaults: {
      model: "seedance-2.0-fast",
      duration: 15,
      resolution: "720P",
      aspectRatio: "9:16",
    },
    promptTemplate: [
      "【成片目标】服饰种草短视频；竖屏 9:16；约 15 秒。",
      "【商品主体】必须以「图片1」中的【{{productName}}】为唯一服装主体。卖点：{{sellingPoints}}。",
      "【创意执行】生活化试穿氛围，柔和自然光，像朋友分享而非硬广。",
      "【分镜导演稿】",
      "第 0–3 秒：手持/半身展示图片1同款{{productName}}，快速建立真实感。",
      "第 3–10 秒：依次展示版型、面料垂感、细节（对应卖点），颜色与图片1一致。",
      "第 10–15 秒：全身或半身定格，微笑收尾，引导了解同款。",
      "【画面纯净】无贴纸字无价签。",
      BASE_CONSTRAINTS,
    ].join("\n"),
  },
  {
    id: "bt-electronics-pain",
    title: "3C · 痛点反转",
    description: "痛点开场 → 功能演示 → CTA 定格",
    category: "electronics",
    categoryLabel: "3C 数码",
    videoType: "痛点解决",
    hookType: "pain",
    tags: ["3C", "痛点", "功能"],
    defaults: {
      model: "seedance-2.0",
      duration: 15,
      resolution: "720P",
      aspectRatio: "9:16",
    },
    promptTemplate: [
      "【成片目标】痛点解决型带货；竖屏 9:16；约 15 秒。",
      "【商品主体】全片以「图片1」中的【{{productName}}】为准。卖点：{{sellingPoints}}。",
      "【创意执行】深灰科技背景，干净产品台。痛点→介入→解决→反馈。",
      "【分镜导演稿】",
      "第 0–3 秒：快速暗示使用困扰，随即切入图片1中的{{productName}}。",
      "第 3–10 秒：逐条演示卖点对应功能，镜头对准按键/接口/屏幕等细节，外观锁定图片1。",
      "第 10–15 秒：产品正面定格，轻微推进，稳定收尾。",
      "【画面纯净】无贴纸字无价签。",
      BASE_CONSTRAINTS,
    ].join("\n"),
  },
  {
    id: "bt-food-visual",
    title: "食品 · 食欲钩子",
    description: "强视觉开场 + 口感/原料卖点",
    category: "food",
    categoryLabel: "食品保健",
    videoType: "视觉冲击",
    hookType: "visual",
    tags: ["食品", "食欲", "竖屏"],
    defaults: {
      model: "seedance-2.0-fast",
      duration: 15,
      resolution: "720P",
      aspectRatio: "9:16",
    },
    promptTemplate: [
      "【成片目标】食品食欲向短视频；竖屏 9:16；约 15 秒。",
      "【商品主体】必须以「图片1」中的【{{productName}}】包装/形态为准。卖点：{{sellingPoints}}。",
      "【创意执行】暖色食欲光，餐桌近景，前 1 秒强视觉抓住停留。",
      "【分镜导演稿】",
      "第 0–3 秒：推近图片1中的{{productName}}，突出包装与食物质感。",
      "第 3–10 秒：可视化卖点（酥脆/浓香/原料等），主体不跑形。",
      "第 10–15 秒：包装正面定格，稳定收尾。",
      "【画面纯净】无贴纸字无价签。",
      BASE_CONSTRAINTS,
    ].join("\n"),
  },
  {
    id: "bt-home-before-after",
    title: "家居 · 前后对比",
    description: "脏乱/不便 → 使用产品 → 清爽结果",
    category: "home",
    categoryLabel: "居家日用",
    videoType: "前后对比",
    hookType: "before_after",
    tags: ["家居", "对比", "清洁"],
    defaults: {
      model: "seedance-2.0",
      duration: 15,
      resolution: "720P",
      aspectRatio: "9:16",
    },
    promptTemplate: [
      "【成片目标】前后对比带货；竖屏 9:16；约 15 秒。",
      "【商品主体】介入与结果镜头必须以「图片1」中的【{{productName}}】为准。卖点：{{sellingPoints}}。",
      "【创意执行】家居桌面场景，自然窗光；对比反差清晰但不夸张失真。",
      "【分镜导演稿】",
      "第 0–3 秒：示意使用前困扰，快速切入图片1中的{{productName}}。",
      "第 3–10 秒：演示使用过程与卖点，产品外观锁定图片1。",
      "第 10–15 秒：清爽结果 + 产品定格收尾。",
      "【画面纯净】无贴纸字无价签。",
      BASE_CONSTRAINTS,
    ].join("\n"),
  },
  {
    id: "bt-jewelry-demo",
    title: "饰品 · 微距质感",
    description: "珠宝微距高光 + 日常百搭收尾",
    category: "jewelry",
    categoryLabel: "饰品配件",
    videoType: "产品演示",
    hookType: "demo",
    tags: ["饰品", "微距", "质感"],
    defaults: {
      model: "seedance-2.0",
      duration: 15,
      resolution: "1080P",
      aspectRatio: "9:16",
    },
    promptTemplate: [
      "【成片目标】饰品质感演示；竖屏 9:16；约 15 秒。",
      "【商品主体】必须以「图片1」中的【{{productName}}】为准。卖点：{{sellingPoints}}。",
      "【创意执行】纯色微景深背景，珠宝高光，精致静物。",
      "【分镜导演稿】",
      "第 0–3 秒：微距推近图片1中的{{productName}}，捕捉折射与材质。",
      "第 3–10 秒：缓慢环绕/平移展示卖点细节，外形与图片1一致。",
      "第 10–15 秒：佩戴或静物定格，稳定收尾。",
      "【画面纯净】无贴纸字无价签。",
      BASE_CONSTRAINTS,
    ].join("\n"),
  },
];

export function getBoutiqueTemplate(id: string): BoutiqueTemplate | undefined {
  return BOUTIQUE_TEMPLATES.find((t) => t.id === id);
}

export function listBoutiqueByCategory(category?: EcommerceCategory): BoutiqueTemplate[] {
  if (!category) return BOUTIQUE_TEMPLATES;
  return BOUTIQUE_TEMPLATES.filter((t) => t.category === category);
}
