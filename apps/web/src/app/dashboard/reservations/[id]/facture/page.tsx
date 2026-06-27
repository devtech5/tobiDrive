import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function FacturePage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const { id } = await params;

  const tenant = await prisma.tenant.findFirst({ where: { clerk_user_id: userId } });
  if (!tenant) redirect("/dashboard");

  const settings = await prisma.settings.findUnique({ where: { tenant_id: tenant.id } });
  const booking = await prisma.booking.findFirst({
    where: { id, tenant_id: tenant.id },
    include: { vehicle: true, driver: true },
  });
  if (!booking) redirect("/dashboard/reservations");

  const logo = settings?.logo_url;
  const orgName = tenant.nom || "Tobi Drive";
  const couleur = settings?.couleur_principale || "#1e293b";

  const dateStr = booking.date_aller.toLocaleString("fr-FR", {
    dateStyle: "full", timeStyle: "short",
  });
  const createdStr = booking.created_at.toLocaleDateString("fr-FR", { dateStyle: "long" });
  const numFacture = `FAC-${booking.id.slice(-8).toUpperCase()}`;

  return (
    <html lang="fr">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Facture {numFacture}</title>
        <style>{`
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1e293b; background: #fff; padding: 40px; max-width: 700px; margin: auto; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; padding-bottom: 24px; border-bottom: 2px solid ${couleur}; }
          .logo-area { display: flex; align-items: center; gap: 12px; }
          .logo-circle { width: 44px; height: 44px; border-radius: 10px; background: ${couleur}; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 18px; flex-shrink: 0; }
          .org-name { font-size: 20px; font-weight: 700; color: ${couleur}; }
          .facture-meta { text-align: right; }
          .facture-num { font-size: 22px; font-weight: 700; color: ${couleur}; }
          .facture-date { font-size: 12px; color: #64748b; margin-top: 4px; }
          .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
          .party-box { background: #f8fafc; border-radius: 10px; padding: 16px; }
          .party-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; font-weight: 600; margin-bottom: 8px; }
          .party-name { font-size: 15px; font-weight: 700; margin-bottom: 4px; }
          .party-detail { font-size: 12px; color: #64748b; line-height: 1.6; }
          .section { margin-bottom: 28px; }
          .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; font-weight: 600; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
          .info-item { display: flex; flex-direction: column; gap: 2px; }
          .info-label { font-size: 11px; color: #94a3b8; }
          .info-value { font-size: 13px; font-weight: 500; color: #1e293b; }
          .route { display: flex; flex-direction: column; gap: 10px; }
          .route-row { display: flex; align-items: flex-start; gap: 12px; }
          .dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; margin-top: 3px; }
          .dot-depart { background: #3b82f6; }
          .dot-arrivee { background: #10b981; }
          .route-label { font-size: 11px; color: #94a3b8; }
          .route-addr { font-size: 13px; font-weight: 500; }
          table { width: 100%; border-collapse: collapse; }
          th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; font-weight: 600; padding: 10px 12px; text-align: left; background: #f8fafc; }
          td { padding: 14px 12px; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
          .amount-row { background: ${couleur}; }
          .amount-row td { color: #fff; font-weight: 700; font-size: 15px; border: none; padding: 16px 12px; border-radius: 0 0 10px 10px; }
          .notes-box { background: #f8fafc; border-radius: 10px; padding: 14px; font-size: 13px; color: #475569; }
          .footer { margin-top: 48px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8; }
          @media print {
            body { padding: 20px; }
            @page { margin: 1cm; }
          }
        `}</style>
      </head>
      <body>
        <div className="header">
          <div className="logo-area">
            {logo ? (
              <img src={logo} alt="Logo" style={{ height: 44, width: "auto", objectFit: "contain" }} />
            ) : (
              <div className="logo-circle">{orgName.charAt(0).toUpperCase()}</div>
            )}
            <div className="org-name">{orgName}</div>
          </div>
          <div className="facture-meta">
            <div className="facture-num">Facture {numFacture}</div>
            <div className="facture-date">Émise le {createdStr}</div>
            <div className="facture-date" style={{ marginTop: 2 }}>Réf. {booking.id}</div>
          </div>
        </div>

        <div className="parties">
          <div className="party-box">
            <div className="party-label">Prestataire</div>
            <div className="party-name">{orgName}</div>
            {tenant.telephone && <div className="party-detail">{tenant.telephone}</div>}
            <div className="party-detail">{tenant.email}</div>
          </div>
          <div className="party-box">
            <div className="party-label">Client</div>
            <div className="party-name">{booking.client_prenom} {booking.client_nom}</div>
            <div className="party-detail">{booking.client_telephone}</div>
            {booking.client_email && <div className="party-detail">{booking.client_email}</div>}
            {booking.client_entreprise && <div className="party-detail">{booking.client_entreprise}</div>}
          </div>
        </div>

        <div className="section">
          <div className="section-title">Détails de la course</div>
          <div style={{ marginBottom: 16 }}>
            <div className="route">
              <div className="route-row">
                <div className="dot dot-depart" />
                <div>
                  <div className="route-label">Départ</div>
                  <div className="route-addr">{booking.depart_adresse}</div>
                </div>
              </div>
              <div className="route-row">
                <div className="dot dot-arrivee" />
                <div>
                  <div className="route-label">Arrivée</div>
                  <div className="route-addr">{booking.arrivee_adresse}</div>
                </div>
              </div>
            </div>
          </div>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Date de la course</span>
              <span className="info-value">{dateStr}</span>
            </div>
            {booking.vehicle && (
              <div className="info-item">
                <span className="info-label">Véhicule</span>
                <span className="info-value">{booking.vehicle.nom}</span>
              </div>
            )}
            <div className="info-item">
              <span className="info-label">Distance</span>
              <span className="info-value">{booking.distance_km} km</span>
            </div>
            <div className="info-item">
              <span className="info-label">Passagers</span>
              <span className="info-value">{booking.passagers}</span>
            </div>
            {booking.driver && (
              <div className="info-item">
                <span className="info-label">Chauffeur</span>
                <span className="info-value">{booking.driver.prenom} {booking.driver.nom}</span>
              </div>
            )}
            {booking.type_trajet && (
              <div className="info-item">
                <span className="info-label">Type de trajet</span>
                <span className="info-value">{booking.type_trajet === "ROUND_TRIP" ? "Aller-retour" : "Aller simple"}</span>
              </div>
            )}
          </div>
        </div>

        <div className="section">
          <div className="section-title">Facturation</div>
          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th style={{ textAlign: "right" }}>Montant</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <div style={{ fontWeight: 600 }}>Course VTC — {booking.depart_adresse.split(",")[0]} → {booking.arrivee_adresse.split(",")[0]}</div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{dateStr} · {booking.distance_km} km · {booking.passagers} passager{booking.passagers > 1 ? "s" : ""}</div>
                </td>
                <td style={{ textAlign: "right", fontWeight: 600 }}>
                  {booking.tarif_total.toLocaleString("fr-FR")} {booking.devise}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="amount-row">
                <td>Total</td>
                <td style={{ textAlign: "right" }}>
                  {booking.tarif_total.toLocaleString("fr-FR")} {booking.devise}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {booking.client_notes && (
          <div className="section">
            <div className="section-title">Notes</div>
            <div className="notes-box">{booking.client_notes}</div>
          </div>
        )}

        <div className="footer">
          Facture générée par Tobi Drive · {orgName} · {new Date().toLocaleDateString("fr-FR", { dateStyle: "long" })}
        </div>

        <script dangerouslySetInnerHTML={{ __html: "window.onload = function() { window.print(); }" }} />
      </body>
    </html>
  );
}
