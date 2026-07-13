/**
 * TikTok 电商视频提示词引擎
 *
 * 基于 higgsfield-seedance2-jineng (675★) 的专业提示词模板
 * 集成 07-ecommerce-ad / 09-product-360 两个 Claude Code Skill
 *
 * 架构：Hook(2s) → 产品展示(3-5s) → 细节推进(3-5s) → 场景融入(2-3s) → 收尾(2s)
 */

// ========== 12 种 Hook（2秒开场抓注意力） ==========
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

// ========== 品类 × 完整广告模板（基于07-ecommerce-ad的5个Example） ==========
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
  // 时尚服饰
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
  // 美妆护肤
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
  // 3C 数码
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
  // 食品饮料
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
  // 珠宝配饰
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
  // 通用电商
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

/** 品类检测 */
function detectCategory(prompt: string): string {
  const rules: Record<string, string[]> = {
    fashion: ["dress", "shirt", "skirt", "suit", "jacket", "pants", "shoe", "bag", "hat", "scarf", "连衣裙", "衬衫", "裤子", "鞋", "包", "帽子", "围巾", "穿搭", "ootd", "fashion", "clothing"],
    beauty: ["makeup", "lipstick", "cream", "serum", "skincare", "口红", "护肤", "美妆", "精华", "面膜", "粉底", "beauty", "cosmetic", "香水", "perfume"],
    electronics: ["phone", "earphone", "headphone", "watch", "camera", "laptop", "手机", "耳机", "手表", "电脑", "平板", "充电", "electronic", "gadget", "tech"],
    food: ["food", "snack", "drink", "coffee", "tea", "cake", "零食", "饮料", "咖啡", "蛋糕", "面包", "食品", "餐饮", "美食", "料理"],
    jewelry: ["ring", "necklace", "bracelet", "diamond", "gold", "silver", "戒指", "项链", "手链", "钻石", "黄金", "珠宝", "jewelry", "jewellery", "gem"],
  };
  const lower = prompt.toLowerCase();
  for (const [cat, keywords] of Object.entries(rules)) {
    if (keywords.some(k => lower.includes(k))) return cat;
  }
  return "default";
}

/** 检测 Hook 类型 */
function detectHook(prompt: string): string {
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
    if (keywords.some(k => lower.includes(k))) return hook;
  }
  return "stop-scroll"; // 默认直接对话式开场
}

/**
 * TikTok 电商广告提示词生成
 * 基于 675★ Higgsfield skills 的专业模板
 */
export function enhancePrompt(userInput: string): string {
  const trimmed = userInput.trim();

  // 已写详细（>200字符），保留原样加 TikTok 电商后缀
  if (trimmed.length > 200) {
    return `TikTok e-commerce ad video: ${trimmed}. Vertical 9:16, trending TikTok aesthetic, same product across all scenes, 4K, 24fps cinematic.`;
  }

  const category = detectCategory(trimmed);
  const hookType = detectHook(trimmed);
  const tpl = AD_TEMPLATES[category] || AD_TEMPLATES.default;
  const hook = HOOKS[hookType] || tpl.hook;

  // 组装完整广告脚本
  return [
    `Generate a TikTok e-commerce ad video for "${trimmed}" on Seedance 2.0.`,
    `[OPENING HOOK - 2 seconds] ${hook}`,
    `[PRODUCT SHOWCASE - 3-5 seconds] ${tpl.showcase}`,
    `[DETAIL PROGRESSION - 3-5 seconds] ${tpl.detail}`,
    `[LIFESTYLE CONTEXT - 2-3 seconds] ${tpl.lifestyle}`,
    `[FINALE - 2 seconds] ${tpl.finale}`,
    `[LIGHTING] ${tpl.lighting}`,
    `[COLOR GRADE] ${tpl.colorGrade}`,
    `[MUSIC] ${tpl.music}`,
    `Technical: 9:16 vertical format, 24fps cinematic, 1080p, same product across all scenes, smooth camera movements, no jump cuts. TikTok trending 2026 aesthetic.`,
  ].join(". ");
}
