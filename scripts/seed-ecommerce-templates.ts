/**
 * 将精品电商模板写入 DB（Template + TemplateCategory）
 * 用法：npx tsx scripts/seed-ecommerce-templates.ts
 */
import { PrismaClient } from "@prisma/client";
import { BOUTIQUE_TEMPLATES } from "../src/lib/ecommerce-templates";

const prisma = new PrismaClient();

async function main() {
  const catBySlug = new Map<string, string>();

  for (const t of BOUTIQUE_TEMPLATES) {
    const slug = `ecom-${t.category}`;
    let categoryId = catBySlug.get(slug);
    if (!categoryId) {
      const cat = await prisma.templateCategory.upsert({
        where: { slug },
        create: { name: t.categoryLabel, slug, icon: null },
        update: { name: t.categoryLabel },
      });
      categoryId = cat.id;
      catBySlug.set(slug, categoryId);
    }

    const existing = await prisma.template.findFirst({
      where: { title: t.title, categoryId },
    });

    const config = {
      type: t.videoType,
      videoType: t.videoType,
      hookType: t.hookType,
      boutiqueId: t.id,
      promptTemplate: t.promptTemplate,
      scriptSkeleton: t.promptTemplate,
      duration: t.defaults.duration,
      aspectRatio: t.defaults.aspectRatio,
      resolution: t.defaults.resolution,
      model: t.defaults.model,
      region: "CN",
      language: "CHINESE",
    };

    if (existing) {
      await prisma.template.update({
        where: { id: existing.id },
        data: {
          description: t.description,
          tags: t.tags,
          config,
          isActive: true,
        },
      });
      console.log("updated", t.id, existing.id);
    } else {
      const created = await prisma.template.create({
        data: {
          title: t.title,
          description: t.description,
          categoryId,
          tags: t.tags,
          config,
          sortOrder: 10,
          isActive: true,
          usageCount: 1000 + Math.floor(Math.random() * 5000),
        },
      });
      console.log("created", t.id, created.id);
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
