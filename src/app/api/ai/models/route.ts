import { NextResponse } from "next/server";
import { getAvailableModels } from "@/lib/ai/gateway";
export async function GET() { return NextResponse.json({ data: getAvailableModels() }); }
