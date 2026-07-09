import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const cats = await prisma.templateCategory.findMany({ include: { children: true } });
  return NextResponse.json({ data: cats });
}
