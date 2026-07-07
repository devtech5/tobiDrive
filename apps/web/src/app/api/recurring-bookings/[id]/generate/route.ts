import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { generateForRule } from "../../route";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { tenant, error } = await requireTenant();
  if (error) return error;
  const { id } = await params;

  const count = await generateForRule(id, tenant!.id);
  return NextResponse.json({ generated: count });
}
