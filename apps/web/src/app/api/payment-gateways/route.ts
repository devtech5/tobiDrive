import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serializeGateway } from "@/lib/payment-gateways-server";

// GET /api/payment-gateways — statut des passerelles du tenant (les champs sensibles ne sont jamais renvoyés en clair)
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const gateways = await prisma.paymentGateway.findMany({
    where: { tenant_id: tenant!.id },
  });

  return NextResponse.json(gateways.map(serializeGateway));
}
