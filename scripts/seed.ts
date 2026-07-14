/**
 * 数据库种子数据
 * 执行方式: npx tsx scripts/seed.ts
 *
 * 包含: 模板分类、示例模板、AI 模型配置、积分商品
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("开始导入种子数据...\n");

  // ========== 1. 模板分类 ==========
  console.log("1. 创建模板分类...");
  const categories = await Promise.all([
    prisma.templateCategory.create({ data: { name: "服饰时尚", slug: "fashion", icon: "Shirt" } }),
    prisma.templateCategory.create({ data: { name: "美妆护肤", slug: "beauty", icon: "Sparkles" } }),
    prisma.templateCategory.create({ data: { name: "食品饮料", slug: "food", icon: "Utensils" } }),
    prisma.templateCategory.create({ data: { name: "3C数码", slug: "3c", icon: "Smartphone" } }),
    prisma.templateCategory.create({ data: { name: "家居生活", slug: "home", icon: "Home" } }),
    prisma.templateCategory.create({ data: { name: "运动户外", slug: "sport", icon: "Dumbbell" } }),
    prisma.templateCategory.create({ data: { name: "鞋包配饰", slug: "shoes-bags", icon: "ShoppingBag" } }),
    prisma.templateCategory.create({ data: { name: "母婴宠物", slug: "baby-pet", icon: "Heart" } }),
  ]);
  console.log(`   ✓ 创建了 ${categories.length} 个分类\n`);

  // ========== 2. 模板数据 ==========
  console.log("2. 创建示例模板...");

  // 精品分镜骨架：生成时经 scriptSkeleton 注入，LLM/规则引擎在骨架内替换商品细节
  const skeletons: Record<string, string> = {
    fashion:
      "[HOOK - 2s] Quick flash-cut to golden-hour lifestyle scene, garment worn naturally. [SHOWCASE - 5s] Smooth 360 rotation on invisible mannequin, fabric flowing, multi-angle drape and fit. [DETAIL - 4s] Macro push-in on fabric weave and stitching, 3 zoom layers. [FINALE - 2s] Return to hero angle, gentle slow spin, light flare finish. Warm golden lighting, romantic color grade.",
    beauty:
      "[HOOK - 2s] Extreme macro of product texture, satisfying slow ASMR reveal. [SHOWCASE - 5s] Bottle on frosted glass with natural ingredients around, slow orbital rotation at 45 degrees. [DETAIL - 4s] Serum viscosity macro, absorption on skin, water droplet close-up. [FINALE - 2s] Hero angle with soft rim light glow, gentle spin to rest. Bright diffused 5600K lighting, warm glowing skin tones.",
    food:
      "[HOOK - 2s] Top-down overhead with steam rising, slow-motion pour with condensation. [SHOWCASE - 5s] Push-in over scattered ingredients, warm amber light. [DETAIL - 4s] Macro on texture: crust, melt, sizzle, cross-section reveal. [FINALE - 2s] Final plating shot with warm glow, gentle steam fade. Golden-hour lighting, appetizing warm color grade.",
    "3c":
      "[HOOK - 2s] Product descends with motion blur onto dark marble, dramatic lighting shift on impact. [SHOWCASE - 5s] Slow dolly-in to 45-degree orbital rotation, blue-white LED accents, metallic edges catching rim light. [DETAIL - 4s] Macro on aluminum grain, button detail, port precision. [FINALE - 2s] Blue accent light sweep across product, slow fade. Cool 5600K key light, high-contrast tech color grade.",
    home:
      "[HOOK - 2s] Before/after room transformation flash. [SHOWCASE - 5s] Slow dolly through styled cozy interior, product in natural context. [DETAIL - 4s] Macro on material texture and craftsmanship. [FINALE - 2s] Wide hero shot of finished space, warm light. Soft window lighting, Scandinavian clean color grade.",
    sport:
      "[HOOK - 2s] Dynamic whip pan onto athlete mid-motion wearing the product. [SHOWCASE - 5s] Slow-motion movement showing stretch and fit from multiple angles. [DETAIL - 4s] Macro on breathable fabric and seam detail. [FINALE - 2s] Confident hero pose at golden hour. Energetic natural lighting, vibrant color grade.",
    "shoes-bags":
      "[HOOK - 2s] Shoe drops into frame in slow motion, dust particles on impact. [SHOWCASE - 5s] 360 orbit on reflective surface, flex demonstration. [DETAIL - 4s] Macro on sole tech, mesh weave, logo stitching. [FINALE - 2s] Runner striding away at sunrise. Directional key light, athletic high-energy grade.",
    "baby-pet":
      "[HOOK - 2s] Adorable pet reaction close-up, ears perk up. [SHOWCASE - 5s] Product presented in bright cozy home, pet interacting naturally. [DETAIL - 4s] Macro on ingredients/material safety details. [FINALE - 2s] Happy pet with owner, warm heartfelt moment. Soft daylight, warm wholesome color grade.",
  };

  const templateData = [
    { title: "夏季连衣裙展示", desc: "适用于服装类商品展示，AI 自动生成多角度展示视频", cat: "fashion", type: "商品展示", tags: ["女装", "夏季", "连衣裙"] },
    { title: "护肤品成分解析", desc: "美妆护肤产品知识科普类视频模板", cat: "beauty", type: "知识科普", tags: ["护肤", "成分", "科普"] },
    { title: "零食开箱测评", desc: "食品类 UGC 种草视频，真实开箱体验", cat: "food", type: "UGC种草", tags: ["零食", "开箱", "测评"] },
    { title: "蓝牙耳机体验", desc: "3C 数码产品深度测评模板", cat: "3c", type: "产品测评", tags: ["耳机", "数码", "测评"] },
    { title: "北欧风家居改造", desc: "家居好物推荐视频模板", cat: "home", type: "好物推荐", tags: ["家居", "北欧风", "改造"] },
    { title: "瑜伽服运动穿搭", desc: "运动户外穿搭展示模板", cat: "sport", type: "穿搭展示", tags: ["瑜伽", "运动", "穿搭"] },
    { title: "口红全色号试色", desc: "美妆产品全色号对比展示", cat: "beauty", type: "产品对比", tags: ["口红", "试色", "美妆"] },
    { title: "智能手表对比评测", desc: "多款产品横向对比评测模板", cat: "3c", type: "对比评测", tags: ["手表", "智能", "对比"] },
    { title: "秋季卫衣新品发布", desc: "服装新品发布宣传视频模板", cat: "fashion", type: "新品发布", tags: ["卫衣", "秋季", "新品"] },
    { title: "香水礼盒开箱", desc: "高端美妆产品开箱种草视频", cat: "beauty", type: "开箱种草", tags: ["香水", "礼盒", "高端"] },
    { title: "运动鞋功能展示", desc: "鞋类产品功能亮点展示模板", cat: "shoes-bags", type: "功能展示", tags: ["运动鞋", "功能", "跑步"] },
    { title: "宠物零食推荐", desc: "宠物用品种草推荐视频", cat: "baby-pet", type: "好物推荐", tags: ["宠物", "零食", "推荐"] },
  ];

  const catMap: Record<string, string> = {};
  for (const c of categories) catMap[c.slug] = c.id;

  for (let i = 0; i < templateData.length; i++) {
    const t = templateData[i];
    await prisma.template.create({
      data: {
        title: t.title,
        description: t.desc,
        categoryId: catMap[t.cat],
        tags: t.tags,
        sortOrder: i,
        usageCount: Math.floor(Math.random() * 5000) + 100,
        config: {
          type: t.type,
          duration: 15,
          aspectRatio: "9:16",
          scriptSkeleton: skeletons[t.cat] || skeletons.fashion,
        },
      },
    });
  }
  console.log(`   ✓ 创建了 ${templateData.length} 个模板\n`);

  // ========== 3. AI 模型配置 ==========
  console.log("3. 创建 AI 模型配置...");
  const models = [
    { name: "Seedance 2.0", provider: "字节跳动", type: "video", creditsPerTask: 10, priority: 1 },
    { name: "可灵", provider: "快手", type: "video", creditsPerTask: 8, priority: 2 },
    { name: "即梦", provider: "字节跳动", type: "image+video", creditsPerTask: 5, priority: 3 },
    { name: "通义万相", provider: "阿里云", type: "image+video", creditsPerTask: 3, priority: 4 },
  ];

  for (const m of models) {
    await prisma.aIModel.create({ data: m });
  }
  console.log(`   ✓ 创建了 ${models.length} 个模型\n`);

  // ========== 4. 积分商品 ==========
  console.log("4. 创建积分商品...");
  const products = [
    { name: "50 积分包", creditsAmount: 50, price: 1990, originalPrice: 2990 },       // ¥19.90
    { name: "150 积分包", creditsAmount: 150, price: 4990, originalPrice: 7990 },      // ¥49.90
    { name: "500 积分包", creditsAmount: 500, price: 12900, originalPrice: 19900 },    // ¥129.00
    { name: "1200 积分包", creditsAmount: 1200, price: 24900, originalPrice: 39900 },  // ¥249.00
  ];

  for (const p of products) {
    await prisma.product.create({ data: p });
  }
  console.log(`   ✓ 创建了 ${products.length} 个积分商品\n`);

  console.log("========================================");
  console.log(" 种子数据导入完成!");
  console.log("========================================");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
