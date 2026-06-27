import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProPageClient } from "./ProPageClient";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    include: { settings: true },
  });
  if (!tenant) return {};
  const s = tenant.settings;
  return {
    title: s?.titre ?? tenant.nom,
    description: s?.description ?? `Réservez un VTC avec ${tenant.nom}`,
  };
}

export default async function ProPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    include: {
      settings: true,
      vehicles: {
        where: { actif: true, module: "VTC" },
        orderBy: { ordre: "asc" },
      },
    },
  });

  if (!tenant) notFound();

  return <ProPageClient tenant={tenant} />;
}
