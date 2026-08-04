import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { finalizeBookingPayment } from "@/lib/booking-payment";

export const runtime = "nodejs";

// POST /api/webhooks/stripe/connect — événements des comptes Stripe connectés (un par tenant).
// Source de vérité pour la confirmation des paiements de réservation, indépendamment du retour navigateur du client.
export async function POST(req: Request) {
  const body = await req.text();
  const sig = (await headers()).get("stripe-signature");
  if (!sig) {
    return NextResponse.json({ error: "Signature manquante" }, { status: 400 });
  }

  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_CONNECT_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  // event.account = le compte connecté à l'origine de l'événement (présent sur tous les events Connect)
  const accountId = event.account;
  if (!accountId) {
    return NextResponse.json({ received: true });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.booking_id;
      const tenantId = session.metadata?.tenant_id;
      if (!bookingId || !tenantId || session.payment_status !== "paid") break;

      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: { settings: true },
      });
      // On vérifie que le compte connecté à l'origine de l'event correspond bien au compte
      // enregistré pour ce tenant — empêche un event d'un autre compte de valider ce booking.
      if (!tenant || tenant.settings?.stripe_account_id !== accountId) break;

      const booking = await prisma.booking.findFirst({ where: { id: bookingId, tenant_id: tenantId } });
      if (!booking) break;

      await finalizeBookingPayment(tenant, booking);
      break;
    }

    case "account.application.deauthorized": {
      // Le tenant a révoqué l'accès directement depuis son dashboard Stripe
      await prisma.settings.updateMany({
        where: { stripe_account_id: accountId },
        data: { stripe_account_id: null },
      });
      break;
    }

    default:
      break;
  }

  return NextResponse.json({ received: true });
}
