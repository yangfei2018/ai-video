import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const page = parseInt(url.searchParams.get("page") || "1");
  const pageSize = parseInt(url.searchParams.get("pageSize") || "12");
  const where: any = { isActive: true };
  const [list, total] = await Promise.all([
    prisma.template.findMany({ where, include: { category: { select: { name: true, slug: true } } }, orderBy: { sortOrder: "asc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.template.count({ where }),
  ]);
  return NextResponse.json({ data: list, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}
