/**
 * TikTok 电商视频提示词引擎
 * 基于 Seedance 官方推荐的四层提示词架构 + 22种爆款视频模板
 *
 * 参考来源:
 * - Seedance 2.0 for Ecommerce 官方文档
 * - KeRo-AI-Prompt-Library (GitHub)
 * - 2026 跨境 AI 视频创作全链路指南
 */

// ========== 品类 × 场景模板 ==========
// Seedance 官方推荐的电影级四层体系：镜头语言 + 光影风格 + 场景设定 + 叙事逻辑

interface PromptTemplate {
  camera: string;
  lighting: string;
  scene: string;
  narrative: string;
  suffix: string;
}

const TEMPLATES: Record<string, PromptTemplate> = {
  // 3C 数码
  electronics: {
    camera: "Close-up macro shot, slow dolly-in, 45-degree orbital rotation, shallow depth of field",
    lighting: "Dramatic studio rim lighting, blue-white highlights on metallic edges, high contrast",
    scene: "Sleek dark marble surface, modern minimalist setting, floating ambient particles",
    narrative: "Problem (noise) → Solution (product on) → Satisfaction (peaceful smile)",
    suffix: "Same product across all scenes, premium tech commercial, 4K",
  },
  // 时尚服装
  fashion: {
    camera: "Slow vertical tilt from hem to collar, 15° pan right, fabric gently moving in breeze",
    lighting: "Studio soft light + warm golden hour overlay, sun-drenched aesthetic",
    scene: "Airy minimal studio, invisible mannequin display, natural window light",
    narrative: "Reveal design → Show fabric texture → Demonstrate fit & movement",
    suffix: "Same garment across all scenes, luxury fashion editorial, 4K",
  },
  // 美妆护肤
  beauty: {
    camera: "Slow zoom-in to tight close-up on label, circular orbit, macro detail",
    lighting: "Ring light soft diffused, specular highlight on cap, warm glow",
    scene: "Frosted glass surface, surrounded by natural ingredients (rose petals/green tea)",
    narrative: "Problem (dry skin) → Application (smooth texture) → Result (glowing skin)",
    suffix: "Same product across all scenes, clean beauty aesthetic, 4K",
  },
  // 食品饮料
  food: {
    camera: "Top-down overhead shot, slow push-in, macro close-up of texture, steam rising",
    lighting: "Warm amber lighting, soft diffused window light, golden hour food glow",
    scene: "Rustic wooden table, natural ingredients scattered, artisan kitchen setting",
    narrative: "Reveal food → Highlight texture/sizzle → Satisfying bite → Happy reaction",
    suffix: "Same dish across all scenes, cinematic food photography, 4K",
  },
  // 家居用品
  home: {
    camera: "Slow panning wide shot, smooth dolly-in, detail close-up of material",
    lighting: "Natural sunlight from large window, warm cozy atmosphere, soft shadows",
    scene: "Modern Scandinavian interior, cozy lived-in space, morning light",
    narrative: "Problem (clutter) → Solution (product organizes) → Result (clean space)",
    suffix: "Same room across all scenes, interior design aesthetic, 4K",
  },
  // 运动户外
  sport: {
    camera: "Drone establishing shot, low-angle hero shot, dynamic action tracking",
    lighting: "Golden hour natural light, warm amber rim light, high contrast shadows",
    scene: "Outdoor mountain/lake/forest, expansive natural landscape, adventure mood",
    narrative: "Challenge (terrain) → Product in action → Achievement (summit/view)",
    suffix: "Same location across all scenes, adventure documentary style, 4K",
  },
  // 通用电商
  default: {
    camera: "Cinematic multi-shot, smooth product rotation, detail close-ups, slow motion",
    lighting: "Professional studio lighting, soft diffused, clean product shadows",
    scene: "Clean modern studio, white/grey background, premium commercial setting",
    narrative: "Product reveal → Key feature demo → Usage scene → Satisfaction",
    suffix: "Same product across all scenes, professional e-commerce video, 4K",
  },
};

// TikTok 爆款视频类型模板（可选覆盖 narrative）
const HOOK_TEMPLATES: Record<string, string> = {
  // 开箱测评
  unboxing: "ASMR unboxing sounds, satisfying package reveal, slow careful unwrapping, close-up texture, premium experience",
  // 对比测试
  comparison: "Split screen before vs after, dramatic transformation, side-by-side comparison, visual proof, shock factor",
  // UGC 种草
  ugc: "Hand-held POV, authentic real person review, natural home lighting, genuine reaction, honest recommendation, trending TikTok aesthetic",
  // 教程演示
  tutorial: "Step-by-step demonstration, text overlay instructions, fast cuts, easy to follow, satisfying result, educational vibe",
  // 暴力测试
  extreme: "Extreme durability test, hammer/water/drop test, product survives intact, visual shock, satisfying durability proof",
  // 源头工厂
  factory: "Warehouse shelves stacked high, factory worker packing orders, "amazing value" showcase, raw authentic feel, trending factory style",
};

/** 检测品类 */
function detectCategory(prompt: string): string {
  const rules: Record<string, string[]> = {
    fashion: ["dress", "shirt", "skirt", "suit", "jacket", "pants", "shoe", "bag", "连衣裙", "衬衫", "衣服", "裤子", "鞋", "包", "穿搭", "ootd"],
    beauty: ["makeup", "lipstick", "cream", "serum", "skincare", "口红", "护肤", "美妆", "精华", "面膜", "粉底"],
    electronics: ["phone", "earphone", "headphone", "watch", "camera", "laptop", "手机", "耳机", "手表", "电脑", "平板", "充电"],
    food: ["food", "snack", "drink", "coffee", "tea", "零食", "饮料", "咖啡", "蛋糕", "面包", "肉", "水果", "食品"],
    home: ["home", "furniture", "lamp", "sofa", "kitchen", "家居", "家具", "厨房", "收纳", "装饰", "灯", "沙发"],
    sport: ["sport", "yoga", "fitness", "outdoor", "camp", "运动", "健身", "瑜伽", "户外", "跑步", "登山", "野营"],
  };
  const lower = prompt.toLowerCase();
  for (const [cat, keywords] of Object.entries(rules)) {
    if (keywords.some(k => lower.includes(k))) return cat;
  }
  return "default";
}

/** 检测视频类型 */
function detectStyle(prompt: string): string {
  const rules: Record<string, string[]> = {
    unboxing: ["开箱", "拆箱", "unboxing", "开盒", "开袋"],
    comparison: ["对比", "前后", "before", "after", "区别", "vs", "效果"],
    tutorial: ["教程", "怎么用", "使用", "how to", "步骤", "方法", "指南"],
    ugc: ["种草", "推荐", "分享", "测评", "review", "心得", "体验"],
    extreme: ["暴力", "测试", "挑战", "极限", "碾压", "摔", "砸", "踩"],
    factory: ["工厂", "源头", "仓库", "清仓", "捡漏", "批发"],
  };
  const lower = prompt.toLowerCase();
  for (const [style, keywords] of Object.entries(rules)) {
    if (keywords.some(k => lower.includes(k))) return style;
  }
  return "";
}

/**
 * 主函数：TikTok 电商提示词增强
 * 基于 Seedance 四层架构 + TikTok 爆款模板
 */
export function enhancePrompt(userInput: string): string {
  const trimmed = userInput.trim();

  // 已写很详细（>200字符），保留原样，只加 TikTok 电商后缀
  if (trimmed.length > 200) {
    return `TikTok e-commerce product video: ${trimmed}. Vertical 9:16 format, trending TikTok aesthetic, same product across all scenes, 4K.`;
  }

  const category = detectCategory(trimmed);
  const style = detectStyle(trimmed);
  const tpl = TEMPLATES[category] || TEMPLATES.default;
  const hook = style ? HOOK_TEMPLATES[style] : "";

  // 组装四层提示词
  const parts = [
    `Product: ${trimmed}`,
    `Camera: ${tpl.camera}`,
    `Lighting: ${tpl.lighting}`,
    `Scene: ${tpl.scene}`,
    `Narrative: ${hook || tpl.narrative}`,
    `${tpl.suffix}. Vertical 9:16 format, TikTok trending 2026.`,
  ];

  return parts.join(". ");
}
