import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const settings = await prisma.settings.findUnique({
    where: { tenant_id: tenant!.id },
  });

  return NextResponse.json(settings ?? {});
}

export async function PUT(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();

  const settings = await prisma.settings.upsert({
    where:  { tenant_id: tenant!.id },
    update: body,
    create: { tenant_id: tenant!.id, ...body },
  });

  return NextResponse.json(settings);
}
