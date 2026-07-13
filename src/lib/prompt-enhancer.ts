/**
 * TikTok 电商视频提示词增强器
 * 专为 TikTok 电商及跨境商家打造，深度适配 TikTok 营销风格与算法逻辑
 */

// 视频类型模板
const VIDEO_STYLES: Record<string, string> = {
  // 商品展示 — 干净棚拍风
  showcase: "Product showcase, {product}, smooth rotation on turntable, soft studio lighting, clean white background, close-up details, professional commercial, 4K, vertical 9:16",
  // UGC 种草 — 真实使用感
  ugc: "UGC style, real person using {product}, authentic reaction, natural home lighting, hand-held camera, first-person POV, genuine review vibes, trending TikTok aesthetic, vertical 9:16, 4K",
  // 开箱 — 仪式感
  unboxing: "ASMR unboxing, {product}, satisfying packaging reveal, close-up macro, clean aesthetic, slow careful unwrapping, premium unboxing experience, TikTok trending, vertical 9:16",
  // 对比测试 — before/after
  comparison: "Before and after transformation, {product} effect demonstration, split screen comparison, dramatic lighting change, satisfying reveal, viral TikTok format, vertical 9:16, 4K",
  // 教程 — how-to
  tutorial: "Quick tutorial, how to use {product}, step by step, clear demonstration, text overlay style, fast cuts, easy to follow, TikTok educational vibe, vertical 9:16",
  // 场景穿搭 — 生活化
  lifestyle: "Lifestyle scene, {product} in real daily use, natural outdoor light, candid moments, aesthetic vlog style, trending TikTok vibe, warm color grading, vertical 9:16, 4K",
  // 快节奏混剪 — TikTok 爆款风
  viral: "Fast-paced montage, {product}, quick cuts, trending transitions, dynamic camera movement, bold text overlays, energetic beat, viral TikTok hook, vertical 9:16, 4K",
};

// 品类特征增强
const CATEGORY_BOOSTS: Record<string, string> = {
  // 服饰
  fashion: "fashion item, fabric texture visible, flattering fit, on-trend style 2026, versatile outfit piece",
  dress: "elegant dress, flowing movement, feminine silhouette, summer collection, romantic mood",
  shirt: "stylish top, breathable cotton, casual chic, wardrobe essential, street style",
  shoes: "trending footwear, sole details, on-foot shot, step motion, unboxing reveal",
  bag: "luxury handbag, leather texture, capacity demo, outfit matching, designer aesthetic",
  // 美妆
  beauty: "beauty product, glass packaging, dropper detail, luxurious texture, spa atmosphere",
  skincare: "skincare routine, water splash, before-after glow, glass skin effect, dermatologist approved",
  lipstick: "lipstick swatch, bold pigment, smooth application, kiss-proof test, color comparison",
  makeup: "full face makeup tutorial, seamless blending, HD close-up, makeup transformation, beauty influencer style",
  // 3C
  electronics: "tech gadget, unboxing experience, sleek design close-up, feature demonstration, futuristic vibe",
  phone: "smartphone review, camera sample, screen display, slim bezel, tech lifestyle",
  earphone: "wireless earbuds, charging case pop, noise cancellation demo, fitness lifestyle, compact design",
  watch: "smartwatch feature demo, wrist shot, health tracking UI, sleek metal finish, daily wear",
  // 食品
  food: "delicious food, steaming hot, cheese pull, crispy bite, mouthwatering close-up, foodie heaven",
  snack: "snack unboxing, crunchy ASMR, flavor test, fun packaging, satisfying bite, mukbang style",
  drink: "refreshing beverage, condensation droplets, pouring shot, ice clinking, summer thirst quencher",
  // 家居
  home: "home decor, cozy room tour, natural sunlight, minimalist aesthetic, organization hack, clean girl style",
  kitchen: "kitchen gadget demo, satisfying cooking process, time-lapse meal prep, modern kitchen, practical tool",
  // 运动
  sport: "sports gear, dynamic action shot, sweat-proof test, outdoor workout, athletic lifestyle, motivation vibe",
  yoga: "yoga outfit, stretch fabric, flexibility demo, calm studio lighting, athletic elegance, mindful movement",
  // 母婴
  baby: "baby product, safe material, parent review, cute setup, nursery aesthetic, gentle colors, soft lighting",
  pet: "pet supplies, adorable pet reaction, product test, fun interaction, pet parent life, warm home vibe",
  // 通用
  default: "product highlight, premium quality, satisfying details, modern aesthetic, must-have item, trending now",
};

// TikTok 风格后缀
const TIKTOK_SUFFIX = "TikTok viral style, engaging hook in first 2 seconds, vertical 9:16 format, natural lighting, authentic feel, trending 2026, no watermark";

/** 检测商品类别 */
function detectCategory(prompt: string): string {
  const rules: [string, string[]][] = [
    ["dress", ["dress", "skirt", "连衣裙", "裙子", "长裙", "短裙", "半身裙"]],
    ["shirt", ["shirt", "t-shirt", "top", "blouse", "衬衫", "T恤", "卫衣", "上衣"]],
    ["shoes", ["shoe", "sneaker", "boot", "鞋", "运动鞋", "靴子", "高跟鞋"]],
    ["bag", ["bag", "purse", "backpack", "包", "钱包", "背包", "手提包"]],
    ["skincare", ["skincare", "cream", "serum", "护肤", "面霜", "精华", "乳液"]],
    ["lipstick", ["lipstick", "lip", "口红", "唇膏", "唇釉"]],
    ["makeup", ["makeup", "cosmetic", "粉底", "眼影", "化妆", "腮红"]],
    ["phone", ["phone", "iphone", "smartphone", "手机", "华为", "小米", "oppo"]],
    ["earphone", ["earphone", "earbuds", "headphone", "耳机", "蓝牙耳机", "airpods"]],
    ["watch", ["watch", "smartwatch", "手表", "智能手表"]],
    ["snack", ["snack", "chip", "cookie", "零食", "饼干", "薯片", "糖果"]],
    ["drink", ["drink", "coffee", "tea", "饮料", "咖啡", "奶茶", "果汁"]],
    ["kitchen", ["kitchen", "cook", "厨房", "锅", "刀具", "料理"]],
    ["yoga", ["yoga", "sport", "瑜伽", "健身", "运动", "跑步"]],
    ["baby", ["baby", "kid", "toy", "婴儿", "宝宝", "儿童", "玩具"]],
    ["pet", ["pet", "dog", "cat", "宠物", "猫", "狗", "猫咪"]],
  ];
  const lower = prompt.toLowerCase();
  for (const [cat, keywords] of rules) {
    if (keywords.some(k => lower.includes(k))) return cat;
  }
  return "default";
}

/** 推断视频类型 */
function detectVideoStyle(prompt: string): string {
  const rules: [string, string[]][] = [
    ["unboxing", ["开箱", "拆箱", "unboxing", "开盒"]],
    ["comparison", ["对比", "前后", "before", "after", "区别", "效果"]],
    ["tutorial", ["教程", "怎么用", "使用", "how to", "步骤", "方法"]],
    ["ugc", ["种草", "推荐", "分享", "测评", "review", "心得"]],
    ["lifestyle", ["穿搭", "搭配", "日常", "场景", "lifestyle", "ootd"]],
    ["viral", ["爆款", "混剪", "快剪", "viral", "热门"]],
  ];
  const lower = prompt.toLowerCase();
  for (const [style, keywords] of rules) {
    if (keywords.some(k => lower.includes(k))) return style;
  }
  return "showcase"; // 默认商品展示
}

export function enhancePrompt(userInput: string): string {
  const trimmed = userInput.trim();

  // 已经写得很详细了（>150字英文或>80字中文），保留原样只加 TikTok 后缀
  if (trimmed.length > 150 || (trimmed.length > 80 && /[一-龥]/.test(trimmed))) {
    return `Create a TikTok e-commerce video: ${trimmed}. ${TIKTOK_SUFFIX}`;
  }

  const category = detectCategory(trimmed);
  const style = detectVideoStyle(trimmed);
  const categoryBoost = CATEGORY_BOOSTS[category] || CATEGORY_BOOSTS.default;

  // 组合模板
  let template = VIDEO_STYLES[style] || VIDEO_STYLES.showcase;
  template = template.replace("{product}", trimmed);

  return `${template}. ${categoryBoost}. ${TIKTOK_SUFFIX}`;
}
