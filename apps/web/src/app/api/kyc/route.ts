import { NextRequest, NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET — liste les documents KYC du tenant
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const docs = await prisma.kycDocument.findMany({
    where: { tenant_id: tenant!.id },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json(docs);
}

// POST — soumet un document KYC
export async function POST(req: NextRequest) {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const body = await req.json();
  const { type, url } = body;

  if (!type || !url) {
    return NextResponse.json({ error: "type et url requis" }, { status: 400 });
  }

  // Upsert par type (on remplace si déjà soumis)
  const existing = await prisma.kycDocument.findFirst({
    where: { tenant_id: tenant!.id, type },
  });

  let doc;
  if (existing) {
    doc = await prisma.kycDocument.update({
      where: { id: existing.id },
      data: { url, statut: "PENDING", admin_note: null, reviewed_at: null },
    });
  } else {
    doc = await prisma.kycDocument.create({
      data: { tenant_id: tenant!.id, type, url, statut: "PENDING" },
    });
  }

  return NextResponse.json(doc, { status: 201 });
}
