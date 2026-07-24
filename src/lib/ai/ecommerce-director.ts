/**
 * 电商向导：表单槽位 → 一条完整中文导演稿（确定性填槽，不调 LLM）
 * 对齐沃创 Phase A「模板 = 导演稿 + 默认参数」
 */

export type EcommerceHookType =
  | "pain"
  | "visual"
  | "ugc"
  | "before_after"
  | "demo";

export type EcommerceCategory =
  | "beauty"
  | "fashion"
  | "electronics"
  | "food"
  | "home"
  | "jewelry"
  | "other";

export interface EcommerceWizardInput {
  productName: string;
  /** 最多 3 条 */
  sellingPoints: string[];
  category: EcommerceCategory;
  hookType: EcommerceHookType;
  hasImage?: boolean;
  aspectRatio?: string;
  duration?: number;
}

const HOOK_LABEL: Record<EcommerceHookType, string> = {
  pain: "痛点反转",
  visual: "视觉冲击",
  ugc: "真实种草",
  before_after: "前后对比",
  demo: "产品演示",
};

const CATEGORY_SCENE: Record<EcommerceCategory, string> = {
  beauty: "干净梳妆台面，柔和顶光，护肤/彩妆电商摄影风",
  fashion: "简约试衣间或纯色背景，柔和侧光，服饰电商风",
  electronics: "深灰科技背景，干净产品台，金属质感高光",
  food: "餐桌近景，暖色食欲光，食欲向短视频风",
  home: "家居桌面/客厅一角，自然窗光，生活场景感",
  jewelry: "纯色或微景深背景，珠宝微距高光，精致静物风",
  other: "简约白底或浅灰背景，柔和商业顶光，电商产品摄影风",
};

const HOOK_OPENING: Record<EcommerceHookType, (name: string) => string> = {
  pain: (name) =>
    `痛点开场：用户常见困扰一闪而过，随即切入「图片1」中的${name}作为解决方案，节奏干脆`,
  visual: (name) =>
    `强视觉开场：镜头快速推近「图片1」中的${name}，材质/细节一眼抓住注意力`,
  ugc: (name) =>
    `种草开场：生活化手持展示「图片1」中的${name}，口吻像真实分享而非硬广`,
  before_after: (name) =>
    `对比开场：先示意使用前困扰，再亮出「图片1」中的${name}，形成反差钩子`,
  demo: (name) =>
    `演示开场：直接进入「图片1」中${name}的核心功能展示，前 1 秒见主体`,
};

const FORCE_CONSTRAINTS = [
  "全片主商品必须以图片1为准，外形、颜色、材质、logo、包装比例全程一致，禁止变形跑色",
  "禁止产品变形、logo 扭曲、材质失真、多余道具抢镜、画面闪烁、手部畸形、画面畸变",
  "禁止标题卡、贴纸字、价格牌、二维码等画面内文字；卖点靠画面与口播表达",
  "运镜以缓慢环绕、平移、推进为主，避免快速翻转与大面积遮挡",
  "不编造图片中看不见的参数、医疗功效或虚假促销信息",
].join("；");

function normalizePoints(points: string[]): string[] {
  return points
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 3);
}

/**
 * 由表单生成一条可原文直投的中文导演稿（黄金三段结构）。
 */
export function buildDirectorScript(input: EcommerceWizardInput): string {
  const name = input.productName.trim() || "商品";
  const points = normalizePoints(input.sellingPoints);
  const ratio = input.aspectRatio || "9:16";
  const duration = input.duration || 15;
  const scene = CATEGORY_SCENE[input.category] || CATEGORY_SCENE.other;
  const hookLabel = HOOK_LABEL[input.hookType] || "产品演示";
  const opening = HOOK_OPENING[input.hookType]?.(name) || HOOK_OPENING.demo(name);
  const imageLock = input.hasImage !== false
    ? `以参考图「图片1」中的【${name}】为唯一主体，全程保持产品外观、颜色、logo、包装完全一致`
    : `以【${name}】为唯一主体，全程保持产品外观、颜色、材质一致（无参考图时勿编造细节）`;

  const pointLines =
    points.length > 0
      ? points.map((p, i) => `卖点${i + 1}：${p}`).join("；")
      : "围绕产品核心卖点做可视化展示，单视频不超过 3 个卖点";

  const midBeats =
    points.length > 0
      ? points
          .map(
            (p, i) =>
              `约第 ${3 + i * Math.floor(7 / Math.max(points.length, 1))}–${3 + (i + 1) * Math.floor(7 / Math.max(points.length, 1))} 秒：画面突出「${p}」，镜头对准图片1对应细节，缓慢推进或微环绕`
          )
          .join("\n")
      : `第 3–10 秒：分镜展示产品质感与使用场景，每个卖点约 2–3 秒，始终锁定图片1主体`;

  return [
    `【成片目标】${hookLabel}向电商短视频；竖屏 ${ratio}；约 ${duration} 秒；信息流带货（3 秒抓停留 → 卖点可视化 → 明确收尾）`,
    `【商品主体】${imageLock}。核心卖点：${pointLines}。`,
    `【创意执行】钩子类型=${hookLabel}。场景灯光：${scene}。`,
    `【分镜导演稿】`,
    `第 0–3 秒（钩子）：${opening}。`,
    midBeats,
    `第 10–${duration} 秒（收尾）：产品定格在图片1正面或最佳角度，轻微呼吸动效，画面稳定无漂移，暗示立即了解/下单（勿出价格牌）。`,
    `【画面纯净】声音层可口播，画面内不加贴纸字与价签。`,
    `【强制约束】${FORCE_CONSTRAINTS}。`,
  ].join("\n");
}

/** 将模板字符串中的槽位替换为用户商品信息 */
export function fillPromptTemplate(
  template: string,
  slots: {
    productName: string;
    sellingPoints?: string[];
    categoryLabel?: string;
  }
): string {
  const points = normalizePoints(slots.sellingPoints || []);
  const pointsText = points.length ? points.map((p, i) => `${i + 1}. ${p}`).join("；") : "（用户未填卖点，请勿编造）";
  return template
    .replace(/\{\{productName\}\}/g, slots.productName.trim() || "商品")
    .replace(/\{\{sellingPoints\}\}/g, pointsText)
    .replace(/\{\{category\}\}/g, slots.categoryLabel || "通用");
}
