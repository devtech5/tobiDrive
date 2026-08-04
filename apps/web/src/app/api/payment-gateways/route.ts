import { NextResponse } from "next/server";
import { requireTenant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isGatewayType } from "@/lib/payment-gateways";
import { serializeGateway } from "@/lib/payment-gateways-server";

// GET /api/payment-gateways — statut des passerelles du tenant (les champs sensibles ne sont jamais renvoyés en clair)
export async function GET() {
  const { tenant, error } = await requireTenant();
  if (error) return error;

  const gateways = await prisma.paymentGateway.findMany({
    where: { tenant_id: tenant!.id },
  });

  // Ignore les passerelles retirées de l'offre (ex. AfribaPay/PayTech) mais encore présentes en base chez d'anciens tenants
  return NextResponse.json(gateways.filter(g => isGatewayType(g.type)).map(serializeGateway));
}
