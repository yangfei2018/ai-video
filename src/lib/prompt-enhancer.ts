/**
 * 电商视频提示词增强器
 * 自动将用户简短输入转换为电商风格的专业提示词
 */

// 通用电商视频前缀
const ECOM_BASE = "Professional e-commerce product video";

// 场景模板
const SCENE_TEMPLATES: Record<string, string> = {
  // 服装
  fashion: "model showcasing clothing, fashion runway style, fabric texture details, soft studio lighting, clean background, elegant movement, slow motion, 4K",
  dress: "model wearing dress in natural sunlight, flowing fabric, outdoor garden setting, golden hour lighting, romantic elegance, cinematic, 4K",
  shirt: "model wearing shirt, crisp fabric, modern office setting, natural window light, professional look, 4K",
  // 美妆
  beauty: "beauty product showcase, macro close-up, glass bottle with reflections, soft diffused lighting, luxury aesthetic, slow camera movement, 4K",
  skincare: "skincare product, water droplets, natural ingredients, spa atmosphere, soft lighting, luxurious feel, macro shots, 4K",
  lipstick: "lipstick application, vibrant colors, glossy texture, beauty studio lighting, smooth motion, fashion magazine style, 4K",
  // 食品
  food: "food product, appetizing presentation, steam rising, warm lighting, slow motion pouring, cinematic food photography, 4K",
  snack: "snack unboxing, crispy texture, fun lifestyle setting, bright natural light, energetic mood, POV angle, 4K",
  drink: "beverage pouring, condensation on glass, refreshing feel, summer vibe, golden hour, slow motion splash, 4K",
  // 3C数码
  electronics: "tech product showcase, sleek design, futuristic lighting, 360 rotation, detail close-ups, premium aesthetic, 4K",
  phone: "smartphone unboxing, screen reflections, modern minimal setting, smooth camera movement, premium tech feel, 4K",
  earphone: "wireless earbuds, dynamic lifestyle shots, urban setting, active movement, sleek design details, 4K",
  // 家居
  home: "home product, cozy interior setting, natural light from window, lifestyle scene, warm atmosphere, slow panning shot, 4K",
  furniture: "furniture showcase, spacious room, modern interior design, natural lighting, elegant simplicity, 4K",
  // 通用
  default: "product showcase, cinematic lighting, smooth camera movement, clean background, professional commercial style, high quality, 4K",
};

// 电商风格关键词
const ECOM_KEYWORDS: Record<string, string[]> = {
  fashion: ["fashion", "dress", "shirt", "skirt", "suit", "jacket", "pants", "clothing", "shoe", "bag"],
  beauty: ["makeup", "beauty", "lipstick", "cream", "serum", "skincare", "facial", "cosmetic"],
  food: ["food", "snack", "drink", "coffee", "tea", "wine", "cake", "bread", "meat", "vegetable", "fruit"],
  electronics: ["phone", "laptop", "earphone", "headphone", "watch", "camera", "tablet", "charger", "cable"],
  home: ["home", "furniture", "sofa", "bed", "lamp", "carpet", "curtain", "decoration", "kitchen"],
};

/** 检测商品类别 */
function detectCategory(prompt: string): string {
  const lower = prompt.toLowerCase();
  for (const [cat, keywords] of Object.entries(ECOM_KEYWORDS)) {
    if (keywords.some(k => lower.includes(k))) return cat;
  }
  return "default";
}

/** 检测具体商品 */
function detectSubCategory(prompt: string): string {
  const rules: [string, string[]][] = [
    ["dress", ["dress", "skirt", "dress"]],
    ["shirt", ["shirt", "t-shirt", "top", "blouse"]],
    ["skincare", ["skincare", "cream", "serum", "essence", "oil"]],
    ["lipstick", ["lipstick", "lip", "gloss", "lipstick"]],
    ["snack", ["snack", "chip", "cookie", "biscuit", "candy"]],
    ["drink", ["drink", "water", "juice", "soda", "coffee", "tea"]],
    ["phone", ["phone", "iphone", "smartphone", "mobile"]],
    ["earphone", ["earphone", "earbuds", "headphone", "airpods"]],
    ["furniture", ["furniture", "sofa", "table", "chair", "bed", "desk"]],
  ];
  const lower = prompt.toLowerCase();
  for (const [sub, keywords] of rules) {
    if (keywords.some(k => lower.includes(k))) return sub;
  }
  return "";
}

/** 主函数：增强提示词 */
export function enhancePrompt(userPrompt: string): string {
  // 如果用户已经写了很长的提示词（>100字符），认为够详细了，只加前缀
  if (userPrompt.length > 100) {
    return `${ECOM_BASE}: ${userPrompt}`;
  }

  const category = detectCategory(userPrompt);
  const subCategory = detectSubCategory(userPrompt);

  // 匹配具体场景模板
  let scenePrompt: string;
  if (subCategory && SCENE_TEMPLATES[subCategory]) {
    scenePrompt = SCENE_TEMPLATES[subCategory];
  } else if (SCENE_TEMPLATES[category]) {
    scenePrompt = SCENE_TEMPLATES[category];
  } else {
    scenePrompt = SCENE_TEMPLATES.default;
  }

  return `${ECOM_BASE}: ${userPrompt}. ${scenePrompt}`;
}
