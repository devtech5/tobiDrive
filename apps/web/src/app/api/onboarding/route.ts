import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  let n = 0;
  while (await prisma.tenant.findUnique({ where: { slug } })) {
    n++;
    slug = `${slugify(base)}-${n}`;
  }
  return slug;
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await req.json();
  const { prenom, nom, telephone, modes, email, devise, pays, nom_organisation, url_site, logo_url } = body;

  if (!prenom || !nom || !telephone || !modes?.length || !email || !nom_organisation) {
    return NextResponse.json({ error: "Champs manquants" }, { status: 400 });
  }

  const existing = await prisma.tenant.findUnique({ where: { clerk_user_id: userId } });
  if (existing) return NextResponse.json({ error: "Compte déjà créé" }, { status: 409 });

  const orgName = String(nom_organisation).trim();
  const slug = await uniqueSlug(orgName);

  const tenant = await prisma.tenant.create({
    data: {
      clerk_user_id: userId,
      email,
      nom:       orgName,
      telephone: telephone ?? null,
      mode:      modes,
      statut:    "PENDING_KYC",
      slug,
      settings: {
        create: {
          timezone: pays === "FR" || pays === "BE" ? "Europe/Paris" : "Africa/Abidjan",
          devise:   devise ?? "XOF",
          pays:     pays ?? null,
          url_site: url_site || null,
          logo_url: logo_url || null,
          notif_email:     true,
          notif_sms:       true,
          notif_whatsapp:  true,
        },
      },
      subscription: {
        create: {
          plan:          "STARTER",
          statut:        "TRIALING",
          trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      },
    },
  });

  return NextResponse.json({ ok: true, tenant_id: tenant.id, slug }, { status: 201 });
}
