/**
 * 模板数据运维 CLI（幂等、可反复执行）
 *
 * 用法见 docs/templates/ops.md
 *
 *   npx tsx scripts/templates-cli.ts status
 *   npx tsx scripts/templates-cli.ts seed-demo
 *   npx tsx scripts/templates-cli.ts upsert --file templates/example.json
 *   npx tsx scripts/templates-cli.ts list
 *   npx tsx scripts/templates-cli.ts get --id <id>
 *   npx tsx scripts/templates-cli.ts deactivate --id <id>
 *   npx tsx scripts/templates-cli.ts activate --id <id>
 *   npx tsx scripts/templates-cli.ts set-cover --id <id> --url https://...
 */
import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEMO_CATEGORIES = [
  { name: "服饰时尚", slug: "fashion", icon: "Shirt" },
  { name: "美妆护肤", slug: "beauty", icon: "Sparkles" },
  { name: "食品饮料", slug: "food", icon: "Utensils" },
  { name: "3C数码", slug: "3c", icon: "Smartphone" },
  { name: "家居生活", slug: "home", icon: "Home" },
  { name: "运动户外", slug: "sport", icon: "Dumbbell" },
  { name: "鞋包配饰", slug: "shoes-bags", icon: "ShoppingBag" },
  { name: "母婴宠物", slug: "baby-pet", icon: "Heart" },
];

const DEMO_SKELETONS: Record<string, string> = {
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

const DEMO_TEMPLATES = [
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

interface TemplatePayload {
  /** 若提供且存在则更新；否则按 title 匹配；都没有则新建 */
  id?: string;
  title: string;
  description?: string;
  /** 分类 slug，如 fashion / beauty */
  categorySlug: string;
  tags?: string[];
  thumbnailUrl?: string | null;
  previewVideoUrl?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  usageCount?: number;
  config?: {
    type?: string;
    duration?: number;
    aspectRatio?: string;
    scriptSkeleton?: string;
    [key: string]: unknown;
  };
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) {
    return process.argv[i + 1];
  }
  return undefined;
}

async function ensureCategories() {
  for (const c of DEMO_CATEGORIES) {
    await prisma.templateCategory.upsert({
      where: { slug: c.slug },
      create: c,
      update: { name: c.name, icon: c.icon },
    });
  }
  const all = await prisma.templateCategory.findMany();
  const map: Record<string, string> = {};
  for (const c of all) map[c.slug] = c.id;
  return map;
}

async function cmdStatus() {
  const [cats, templates, active] = await Promise.all([
    prisma.templateCategory.count(),
    prisma.template.count(),
    prisma.template.count({ where: { isActive: true } }),
  ]);
  console.log(JSON.stringify({ categories: cats, templates, active, inactive: templates - active }, null, 2));
}

async function cmdList() {
  const list = await prisma.template.findMany({
    include: { category: { select: { name: true, slug: true } } },
    orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }],
  });
  const rows = list.map((t) => {
    const cfg = (t.config || {}) as Record<string, unknown>;
    return {
      id: t.id,
      title: t.title,
      category: t.category?.slug || null,
      type: cfg.type || null,
      duration: cfg.duration || null,
      aspectRatio: cfg.aspectRatio || null,
      hasSkeleton: Boolean(cfg.scriptSkeleton),
      hasCover: Boolean(t.thumbnailUrl),
      isActive: t.isActive,
      sortOrder: t.sortOrder,
    };
  });
  console.log(JSON.stringify({ total: rows.length, data: rows }, null, 2));
}

async function cmdGet(id: string) {
  const t = await prisma.template.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!t) {
    console.error(`模板不存在: ${id}`);
    process.exit(1);
  }
  console.log(JSON.stringify(t, null, 2));
}

async function upsertOne(payload: TemplatePayload, catMap: Record<string, string>) {
  const categoryId = catMap[payload.categorySlug];
  if (!categoryId) {
    throw new Error(`未知分类 slug: ${payload.categorySlug}。可用: ${Object.keys(catMap).join(", ")}`);
  }
  if (!payload.title?.trim()) throw new Error("title 必填");

  const config = {
    type: payload.config?.type || "商品展示",
    duration: payload.config?.duration ?? 10,
    aspectRatio: payload.config?.aspectRatio || "9:16",
    scriptSkeleton:
      payload.config?.scriptSkeleton ||
      DEMO_SKELETONS[payload.categorySlug] ||
      DEMO_SKELETONS.fashion,
    ...payload.config,
  };

  let existing =
    (payload.id
      ? await prisma.template.findUnique({ where: { id: payload.id } })
      : null) ||
    (await prisma.template.findFirst({ where: { title: payload.title.trim() } }));

  const data = {
    title: payload.title.trim(),
    description: payload.description ?? null,
    categoryId,
    tags: payload.tags || [],
    thumbnailUrl: payload.thumbnailUrl ?? existing?.thumbnailUrl ?? null,
    previewVideoUrl: payload.previewVideoUrl ?? existing?.previewVideoUrl ?? null,
    sortOrder: payload.sortOrder ?? existing?.sortOrder ?? 0,
    isActive: payload.isActive ?? true,
    usageCount: payload.usageCount ?? existing?.usageCount ?? 0,
    config,
  };

  if (existing) {
    const updated = await prisma.template.update({ where: { id: existing.id }, data });
    return { action: "updated", id: updated.id, title: updated.title };
  }
  const created = await prisma.template.create({ data });
  return { action: "created", id: created.id, title: created.title };
}

async function cmdUpsertFile(filePath: string) {
  const abs = path.isAbsolute(filePath) ? filePath : path.join(process.cwd(), filePath);
  if (!fs.existsSync(abs)) {
    console.error(`文件不存在: ${abs}`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(abs, "utf8"));
  const items: TemplatePayload[] = Array.isArray(raw) ? raw : raw.templates ? raw.templates : [raw];
  const catMap = await ensureCategories();
  const results = [];
  for (const item of items) {
    results.push(await upsertOne(item, catMap));
  }
  console.log(JSON.stringify({ ok: true, count: results.length, results }, null, 2));
}

async function cmdSeedDemo() {
  const catMap = await ensureCategories();
  console.log(`分类就绪: ${Object.keys(catMap).length} 个`);
  const results = [];
  for (let i = 0; i < DEMO_TEMPLATES.length; i++) {
    const t = DEMO_TEMPLATES[i];
    results.push(
      await upsertOne(
        {
          title: t.title,
          description: t.desc,
          categorySlug: t.cat,
          tags: t.tags,
          sortOrder: i,
          config: {
            type: t.type,
            duration: 15,
            aspectRatio: "9:16",
            scriptSkeleton: DEMO_SKELETONS[t.cat] || DEMO_SKELETONS.fashion,
          },
        },
        catMap
      )
    );
  }
  console.log(JSON.stringify({ ok: true, count: results.length, results }, null, 2));
}

async function cmdSetActive(id: string, isActive: boolean) {
  const t = await prisma.template.update({ where: { id }, data: { isActive } });
  console.log(JSON.stringify({ ok: true, id: t.id, title: t.title, isActive: t.isActive }, null, 2));
}

async function cmdSetCover(id: string, url: string) {
  const t = await prisma.template.update({
    where: { id },
    data: { thumbnailUrl: url },
  });
  console.log(JSON.stringify({ ok: true, id: t.id, title: t.title, thumbnailUrl: t.thumbnailUrl }, null, 2));
}

async function main() {
  const cmd = process.argv[2] || "status";
  try {
    switch (cmd) {
      case "status":
        await cmdStatus();
        break;
      case "list":
        await cmdList();
        break;
      case "get": {
        const id = arg("id");
        if (!id) throw new Error("需要 --id");
        await cmdGet(id);
        break;
      }
      case "seed-demo":
        await cmdSeedDemo();
        break;
      case "upsert": {
        const file = arg("file");
        if (!file) throw new Error("需要 --file path/to.json");
        await cmdUpsertFile(file);
        break;
      }
      case "deactivate": {
        const id = arg("id");
        if (!id) throw new Error("需要 --id");
        await cmdSetActive(id, false);
        break;
      }
      case "activate": {
        const id = arg("id");
        if (!id) throw new Error("需要 --id");
        await cmdSetActive(id, true);
        break;
      }
      case "set-cover": {
        const id = arg("id");
        const url = arg("url");
        if (!id || !url) throw new Error("需要 --id 和 --url");
        await cmdSetCover(id, url);
        break;
      }
      case "ensure-categories": {
        const map = await ensureCategories();
        console.log(JSON.stringify({ ok: true, categories: map }, null, 2));
        break;
      }
      default:
        console.error(`未知命令: ${cmd}`);
        console.error("可用: status | list | get | seed-demo | upsert | activate | deactivate | set-cover | ensure-categories");
        process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
