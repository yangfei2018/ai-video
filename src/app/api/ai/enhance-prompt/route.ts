import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { enhancePromptSmart, translateToEnglish } from "@/lib/ai/llm-enhancer";
import {
  buildDirectorScript,
  fillPromptTemplate,
  type EcommerceCategory,
  type EcommerceHookType,
} from "@/lib/ai/ecommerce-director";
import { getBoutiqueTemplate } from "@/lib/ecommerce-templates";

/**
 * mode=enhance（默认）：中文轻润色（覆盖输入框）
 * mode=director：带货导演重写（黄金三段 + 图片1锁定 + 强制约束）
 * mode=wizard：表单填槽生成导演稿（不调 LLM；可选 templateId）
 * mode=sync：把当前中文稿译成英文 Seedance Prompt（可选）
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "请先登录" }, { status: 401 });
    }

    const body = await req.json();
    const {
      mode = "enhance",
      prompt,
      chineseScript,
      aspectRatio,
      duration,
      resolution,
      category,
      hook,
      hasImage,
      productName,
      sellingPoints,
      hookType,
      templateId,
    } = body;

    const durationNum =
      typeof duration === "number" ? duration : parseInt(duration) || undefined;

    if (mode === "sync") {
      if (!chineseScript?.trim()) {
        return NextResponse.json({ error: "缺少中文脚本" }, { status: 400 });
      }
      const english = await translateToEnglish(chineseScript, {
        aspectRatio,
        duration: durationNum,
      });
      if (!english) {
        return NextResponse.json(
          { error: "中文稿翻译英文失败，请稍后重试" },
          { status: 502 }
        );
      }
      return NextResponse.json({ english, source: "llm" });
    }

    if (mode === "wizard") {
      const name = String(productName || "").trim();
      if (!name) {
        return NextResponse.json({ error: "请填写商品名称" }, { status: 400 });
      }
      const points = Array.isArray(sellingPoints)
        ? sellingPoints.map((p: unknown) => String(p || "").trim()).filter(Boolean).slice(0, 3)
        : [];

      if (templateId) {
        const tpl = getBoutiqueTemplate(String(templateId));
        if (!tpl) {
          return NextResponse.json({ error: "模板不存在" }, { status: 404 });
        }
        const filled = fillPromptTemplate(tpl.promptTemplate, {
          productName: name,
          sellingPoints: points,
          categoryLabel: tpl.categoryLabel,
        });
        return NextResponse.json({
          enhanced: filled,
          source: "template",
          enhanceMode: "wizard",
          defaults: tpl.defaults,
          templateId: tpl.id,
        });
      }

      const script = buildDirectorScript({
        productName: name,
        sellingPoints: points,
        category: (category as EcommerceCategory) || "other",
        hookType: (hookType as EcommerceHookType) || (hook as EcommerceHookType) || "demo",
        hasImage: Boolean(hasImage),
        aspectRatio,
        duration: durationNum,
      });
      return NextResponse.json({
        enhanced: script,
        source: "rules",
        enhanceMode: "wizard",
      });
    }

    if (!prompt?.trim()) {
      return NextResponse.json({ error: "请先输入商品描述或卖点" }, { status: 400 });
    }

    const enhanceMode = mode === "director" ? "director" : "enhance";
    const result = await enhancePromptSmart(prompt, {
      aspectRatio,
      duration: durationNum,
      resolution,
      category,
      hook,
      hasImage: Boolean(hasImage),
      enhanceMode,
    });

    return NextResponse.json({
      enhanced: result.prompt,
      source: result.source,
      fallbackReason: result.fallbackReason,
      enhanceMode: result.enhanceMode || enhanceMode,
    });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "增强失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
