/** 获取商品列表 GET /api/orders/products?type=credits|subscription */
import { NextRequest, NextResponse } from "next/server";
import { listCatalog } from "@/lib/product-catalog";
import { useDevDataStore } from "@/lib/dev-store";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");

  // 开发环境：直接返回内置目录，无需数据库
  if (useDevDataStore()) {
    return NextResponse.json({ data: listCatalog(type) });
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const where: { isActive: boolean; type?: string } = { isActive: true };
    if (type === "credits" || type === "subscription") where.type = type;
    const products = await prisma.product.findMany({
      where,
      orderBy: { sortOrder: "asc" },
    });
    if (products.length > 0) return NextResponse.json({ data: products });
    // 库空时回退目录，避免页面空白
    return NextResponse.json({ data: listCatalog(type) });
  } catch {
    return NextResponse.json({ data: listCatalog(type) });
  }
}
