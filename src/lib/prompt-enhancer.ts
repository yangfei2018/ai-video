/**
 * TikTok 电商视频提示词引擎
 *
 * 基于 higgsfield-seedance2-jineng 的专业提示词模板
 * 架构：Hook(2s) → 产品展示(3-5s) → 细节推进(3-5s) → 场景融入(2-3s) → 收尾(2s)
 */

const HOOKS: Record<string, string> = {
  "product-drop": "Dark minimal background. Product descends with motion blur into frame, dramatic lighting shift on impact. Slow-motion landing",
  "texture-asmr": "Extreme macro close-up of product texture — fabric weave, metal grain, surface detail. Satisfying slow reveal, ASMR quality",
  "before-after": "Split-screen transformation. Left: problem state. Right: solved with product. Dramatic reveal, visual shock contrast",
  "stop-scroll": "Model looks directly at camera, hand gesture to stop scrolling, confident eye contact, trending TikTok direct-address style",
  "unboxing": "Hands open premium packaging slowly, product emerges into soft light, satisfying unwrap sounds, premium reveal moment",
  "color-variants": "Products line up in formation, each rotating to show different colors, quick cuts matching music beat, visual cascade",
  "ingredient-burst": "Product ingredients explode outward in slow motion — dynamic, colorful, energetic, frozen moment then resume",
  "problem-snap": "Quick text overlay of pain point → product appears with solution guarantee text, before/after flash, satisfying resolution",
  "in-hand-tease": "Hands holding product, demonstrating ONE key feature in 2 seconds, finger tracing detail, quick smirk or nod of approval",
  "lifestyle-flash": "Quick flash-cut to beautiful relatable lifestyle scene — product integrated naturally, aspirational moment, golden hour",
  "scarcity": "Text overlay 'Limited Drop' or 'Only X Left', product pulses with subtle glow, urgency signal, countdown aesthetic",
  "creator-reaction": "Creator unboxes product, eyes light up, genuine surprise, brief gasp or silent 'wow' moment, authentic reaction",
};

interface AdTemplate {
  hook: string;
  showcase: string;
  detail: string;
  lifestyle: string;
  finale: string;
  lighting: string;
  colorGrade: string;
  music: string;
}

const AD_TEMPLATES: Record<string, AdTemplate> = {
  fashion: {
    hook: HOOKS["lifestyle-flash"],
    showcase: "Smooth 360° rotation on invisible mannequin, fabric flowing gently, multi-angle views showing drape and fit. 6-8 second full rotation",
    detail: "Macro push-in on fabric texture, stitching detail, zipper/button close-up. Start wide, zoom into detail, zoom into macro, zoom back out. 3-5 zoom layers",
    lifestyle: "Model walking outdoors in golden hour, natural confident stride, candid movement, urban or garden setting. Warm sunlight through fabric",
    finale: "Return to hero angle front-facing. Brand name fade-in. Gentle slow spin. Light flare finish",
    lighting: "Natural window light for studio shots | Warm golden hour for lifestyle | Studio key light from 45° top-left for product | 60% fill light",
    colorGrade: "Warm, romantic tones on lifestyle | Clean white for product shots | Slight warmth (3500K)",
    music: "Upbeat sophisticated 120 BPM trending audio",
  },
  beauty: {
    hook: HOOKS["texture-asmr"],
    showcase: "Product centered on frosted glass, surrounded by natural ingredients. Slow orbital rotation, 45° angle. Dropper/spatula slow-motion application",
    detail: "Macro push-in on serum texture — viscosity, clarity, absorption. Before/after on skin. Water droplet close-up with condensation",
    lifestyle: "Model applying product in bright bathroom, morning sunlight, genuine skincare routine, self-care moment, glowing skin visible",
    finale: "Return to hero angle. Key benefit text overlay. Bottle with soft rim light glow. Gentle spin to rest",
    lighting: "Bright diffused window light (5600K) | Warm uplighting on bottle | Soft ring light for skin glow | Minimal shadows",
    colorGrade: "Warm glowing skin tones | Bright golden bottle highlights | Clean white background",
    music: "Uplifting light 110 BPM wellness vibe",
  },
  electronics: {
    hook: HOOKS["product-drop"],
    showcase: "Product on dark marble surface. Slow dolly-in to 45° orbital rotation. Blue-white LED accent lighting. Metallic edges catching rim light",
    detail: "Macro push-in on texture — aluminum grain, button detail, port precision. Exploded view if applicable. Feature callout overlays",
    lifestyle: "Quick cuts: person using product in modern workspace, commute, gym. Sleek futuristic aesthetic. Urban night setting",
    finale: "All products shown in formation. Key spec text overlay. Blue accent light sweep across product. Slow fade",
    lighting: "45° top-left key light, cool 5600K | Blue accent rim light | Dark background with subtle gradient | Reflective black surface",
    colorGrade: "Cool tech-forward (blacks, blues, subtle whites) | High contrast | 99% sRGB accuracy",
    music: "Modern electronic 130 BPM trend-forward",
  },
  food: {
    hook: HOOKS["texture-asmr"],
    showcase: "Top-down overhead, slow push-in, steam rising, ingredients scattered. Warm amber lighting. Slow-motion pouring with condensation",
    detail: "Macro on texture — crust, crumb, melt, sizzle. Ingredient close-ups. Cross-section reveal. Steam and particle detail",
    lifestyle: "Friends gathering, clinking glasses, warm cozy kitchen. Natural laughter, candlelight. First-person POV taking bite",
    finale: "Final plating shot. Brand name with warm glow. 'Order Now' CTA. Gentle steam fade",
    lighting: "Golden hour natural light | Warm uplighting from below | Soft diffused fill | 3200K warm tone",
    colorGrade: "Warm golden cozy tones (coffee browns, amber light) | Appetizing saturation | Rich blacks",
    music: "Acoustic warm 90 BPM morning vibes | ASMR pouring, sizzling sounds",
  },
  jewelry: {
    hook: HOOKS["product-drop"],
    showcase: "Product on black velvet in spotlight. Dramatic single hard light creating facet sparkle. Ultra-slow 360° rotation, 15+ seconds. Diamond fire catching light",
    detail: "Macro push-in on stone facets, setting detail, hallmark engraving. Extreme close-up of sparkle pattern. Light passing through gemstone",
    lifestyle: "Elegant hand wearing piece, candlelit dinner setting, romantic warm lighting. Slow intimate movements. Soft focus background",
    finale: "Return to hero angle on velvet. Brand name elegant serif font. Gentle sparkle animation. Slow fade to black",
    lighting: "30° side hard directional light for sparkle | Minimal fill for drama | Strong rim light | Dark gradient background",
    colorGrade: "Warm romantic on lifestyle | Cool dramatic on product | Black velvet surface",
    music: "Romantic piano/strings 80 BPM emotional score | Subtle sparkle sound",
  },
  default: {
    hook: HOOKS["stop-scroll"],
    showcase: "Product centered on clean studio background. Smooth 360° rotation, 6-8 seconds. Key light from 45° top-left. Multi-angle showcase with pause at hero angle",
    detail: "Macro push-in on key features — material texture, logo, unique design element. Start wide, zoom to detail, zoom back. 3-5 zoom layers",
    lifestyle: "Product in natural use context — desk, home, outdoor. Authentic candid moment. Golden hour or soft window light. Relatable everyday scene",
    finale: "Return to hero angle. Product name + key feature overlay. Gentle spin. Call to action text with subtle glow animation",
    lighting: "45° top-left key light (5000K) | 60% fill from opposite side | Soft rim light for background separation | Clean white background",
    colorGrade: "Clean professional commercial | Accurate product colors | Slight warmth for lifestyle | 99% sRGB",
    music: "Modern upbeat 110 BPM trending audio | Professional and energetic",
  },
};

export interface EnhancePromptOptions {
  aspectRatio?: string;
  category?: string;
  hook?: string;
  /** 模板自带的精品镜头骨架，会优先拼入 */
  scriptSkeleton?: string;
  skipEnhance?: boolean;
  /** 实际生成时长（秒），分镜段数按此裁剪 */
  duration?: number;
  /** 实际输出分辨率，写入 Technical 段 */
  resolution?: string;
}

/** 品类检测 */
export function detectCategory(prompt: string): string {
  const rules: Record<string, string[]> = {
    fashion: ["dress", "shirt", "skirt", "suit", "jacket", "pants", "shoe", "bag", "hat", "scarf", "连衣裙", "衬衫", "裤子", "鞋", "包", "帽子", "围巾", "穿搭", "ootd", "fashion", "clothing", "卫衣"],
    beauty: ["makeup", "lipstick", "cream", "serum", "skincare", "口红", "护肤", "美妆", "精华", "面膜", "粉底", "beauty", "cosmetic", "香水", "perfume"],
    electronics: ["phone", "earphone", "headphone", "watch", "camera", "laptop", "手机", "耳机", "手表", "电脑", "平板", "充电", "electronic", "gadget", "tech", "蓝牙"],
    food: ["food", "snack", "drink", "coffee", "tea", "cake", "零食", "饮料", "咖啡", "蛋糕", "面包", "食品", "餐饮", "美食", "料理"],
    jewelry: ["ring", "necklace", "bracelet", "diamond", "gold", "silver", "戒指", "项链", "手链", "钻石", "黄金", "珠宝", "jewelry", "jewellery", "gem"],
  };
  const lower = prompt.toLowerCase();
  for (const [cat, keywords] of Object.entries(rules)) {
    if (keywords.some((k) => lower.includes(k))) return cat;
  }
  return "default";
}

/** 检测 Hook 类型 */
export function detectHook(prompt: string): string {
  const rules: Record<string, string[]> = {
    "before-after": ["对比", "前后", "before", "after", "vs", "效果", "变化"],
    unboxing: ["开箱", "拆箱", "unboxing", "开盒"],
    "texture-asmr": ["材质", "细节", "特写", "ASMR", "asmr", "texture"],
    "color-variants": ["颜色", "多色", "配色", "颜色对比", "variant"],
    "problem-snap": ["痛点", "问题", "解决", "problem", "solution"],
    "creator-reaction": ["测评", "种草", "推荐", "review"],
    "in-hand-tease": ["功能", "使用", "演示", "操作"],
  };
  const lower = prompt.toLowerCase();
  for (const [hook, keywords] of Object.entries(rules)) {
    if (keywords.some((k) => lower.includes(k))) return hook;
  }
  return "stop-scroll";
}

export interface SellPoints {
  product: string;
  benefits: string[];
  rawSummary: string;
}

/**
 * 从长描述中抽取卖点：不丢用户信息，再套五段结构。
 * 优先取首句/首行作为商品主体，其余作利益点。
 */
export function extractSellPoints(text: string): SellPoints {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const parts = normalized
    .split(/[\n；;。！!？?]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const product = (parts[0] || normalized).slice(0, 120);
  const benefits = parts.slice(1, 6).map((b) => b.slice(0, 80));
  if (benefits.length === 0 && normalized.length > product.length) {
    benefits.push(normalized.slice(product.length).trim().slice(0, 200));
  }

  return {
    product,
    benefits: benefits.filter(Boolean),
    rawSummary: [product, ...benefits].join(". ").slice(0, 400),
  };
}

function technicalLine(aspectRatio: string, resolution?: string): string {
  const res = resolution ? `${resolution} output` : "high definition output";
  return `Technical: ${aspectRatio} format, 24fps cinematic, ${res}, same product across all scenes, smooth camera movements, no jump cuts. TikTok trending 2026 aesthetic.`;
}

/**
 * 按实际生成时长裁剪分镜段数：
 * - ≤6s：开场 + 展示（模型在极短时长内执行不了五段分镜）
 * - 7–11s：开场 + 展示 + 收尾
 * - ≥12s：完整五段式
 */
function buildSegments(
  productLabel: string,
  tpl: AdTemplate,
  hook: string,
  aspectRatio: string,
  duration: number,
  resolution?: string,
  extraBenefits?: string[]
): string {
  const benefitLine =
    extraBenefits && extraBenefits.length > 0
      ? ` Key selling points to emphasize visually: ${extraBenefits.join("; ")}.`
      : "";
  const intro = `Generate a TikTok e-commerce ad video for "${productLabel}"${benefitLine ? `.${benefitLine.replace(/\.$/, "")}` : ""}`;
  const style = [`[LIGHTING] ${tpl.lighting}`, `[COLOR GRADE] ${tpl.colorGrade}`, `[MUSIC] ${tpl.music}`];
  const tech = technicalLine(aspectRatio, resolution).replace(/\.$/, "");

  let shots: string[];
  if (duration <= 6) {
    const showcaseSec = Math.max(duration - 2, 2);
    shots = [
      `[OPENING HOOK - 2 seconds] ${hook}`,
      `[PRODUCT SHOWCASE - ${showcaseSec} seconds] ${tpl.showcase}`,
    ];
  } else if (duration <= 11) {
    const showcaseSec = Math.max(duration - 4, 4);
    shots = [
      `[OPENING HOOK - 2 seconds] ${hook}`,
      `[PRODUCT SHOWCASE - ${showcaseSec} seconds] ${tpl.showcase}`,
      `[FINALE - 2 seconds] ${tpl.finale}`,
    ];
  } else {
    shots = [
      `[OPENING HOOK - 2 seconds] ${hook}`,
      `[PRODUCT SHOWCASE - 3-5 seconds] ${tpl.showcase}`,
      `[DETAIL PROGRESSION - 3-5 seconds] ${tpl.detail}`,
      `[LIFESTYLE CONTEXT - 2-3 seconds] ${tpl.lifestyle}`,
      `[FINALE - 2 seconds] ${tpl.finale}`,
    ];
  }

  return `${[intro, ...shots, ...style, tech].join(". ")}.`;
}

/**
 * TikTok 电商广告提示词生成
 * - 短输入：品类模板分镜（段数按 duration 裁剪）
 * - 长输入：先抽卖点，再套分镜（不再只加后缀）
 * - aspectRatio / resolution 与 UI / API 实际参数对齐
 */
export function enhancePrompt(userInput: string, options: EnhancePromptOptions = {}): string {
  const trimmed = userInput.trim();
  if (!trimmed) return trimmed;
  if (options.skipEnhance) return trimmed;

  const aspectRatio = options.aspectRatio || "9:16";
  const duration = options.duration || 10;
  const category = options.category || detectCategory(trimmed);
  const hookType = options.hook || detectHook(trimmed);
  const tpl = AD_TEMPLATES[category] || AD_TEMPLATES.default;
  const hook = HOOKS[hookType] || tpl.hook;

  if (options.scriptSkeleton?.trim()) {
    const sell = extractSellPoints(trimmed);
    return [
      options.scriptSkeleton.trim(),
      `Product focus: "${sell.rawSummary}".`,
      technicalLine(aspectRatio, options.resolution),
    ].join(" ");
  }

  // 长描述：抽卖点再套分镜，避免 >200 字只加劣质后缀
  if (trimmed.length > 200) {
    const sell = extractSellPoints(trimmed);
    return buildSegments(sell.product, tpl, hook, aspectRatio, duration, options.resolution, sell.benefits);
  }

  return buildSegments(trimmed, tpl, hook, aspectRatio, duration, options.resolution);
}

/** 智能生成：把中文卖点扩成可读草稿（供 UI 预填，仍由 enhancePrompt 最终结构） */
export function draftSmartPrompt(userInput: string, options: EnhancePromptOptions = {}): string {
  const category = options.category || detectCategory(userInput);
  const sell = extractSellPoints(userInput || "商品展示");
  const categoryLabel: Record<string, string> = {
    fashion: "时尚服饰",
    beauty: "美妆护肤",
    electronics: "3C数码",
    food: "食品饮料",
    jewelry: "珠宝配饰",
    default: "电商商品",
  };
  const benefits =
    sell.benefits.length > 0 ? sell.benefits.join("、") : "高品质、值得购买";
  return `${categoryLabel[category] || "电商商品"}推广：${sell.product}。核心卖点：${benefits}。适合竖屏短视频带货。`;
}
