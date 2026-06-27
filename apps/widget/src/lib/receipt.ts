import type { BookingFormData } from '../types/booking'
import type { WidgetConfig } from '../types/widget-config'
import { formatDevise, formatDuration } from './tariff'

export function downloadReceipt(data: BookingFormData, config: WidgetConfig, bookingId?: string) {
  const date = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
  const heure = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  const vehicle = config.vehicles.find((v) => v.id === data.vehicle_id)
  const ref = bookingId ?? `TBD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`

  const options = data.options
    .map((id) => config.options_extras.find((o) => o.id === id))
    .filter(Boolean)

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Reçu de réservation — ${ref}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #111827; background: #fff; padding: 40px; max-width: 600px; margin: 0 auto; }
    .header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 20px; border-bottom: 2px solid #0F172A; margin-bottom: 28px; }
    .brand { font-size: 22px; font-weight: 800; color: #0F172A; letter-spacing: -0.5px; }
    .brand span { color: #2563EB; }
    .ref { font-size: 12px; color: #6B7280; text-align: right; }
    .ref strong { display: block; font-size: 15px; color: #0F172A; font-weight: 700; }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #9CA3AF; margin-bottom: 10px; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; padding: 7px 0; border-bottom: 1px solid #F3F4F6; }
    .row:last-child { border-bottom: none; }
    .label { font-size: 13px; color: #6B7280; }
    .value { font-size: 13px; color: #111827; font-weight: 500; text-align: right; max-width: 320px; }
    .route { background: #F9FAFB; border-radius: 10px; padding: 14px 16px; margin-bottom: 24px; }
    .route-row { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 8px; }
    .route-row:last-child { margin-bottom: 0; }
    .dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; margin-top: 3px; }
    .dot-green { background: #22C55E; }
    .dot-red { background: #EF4444; }
    .route-text { font-size: 13px; color: #111827; }
    .route-label { font-size: 10px; color: #9CA3AF; margin-bottom: 2px; }
    .total { background: #0F172A; color: #fff; border-radius: 10px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; margin-top: 24px; }
    .total-label { font-size: 13px; opacity: 0.7; }
    .total-amount { font-size: 24px; font-weight: 800; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #E5E7EB; text-align: center; font-size: 11px; color: #9CA3AF; }
    .badge { display: inline-block; background: #DCFCE7; color: #166534; font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 99px; margin-bottom: 16px; }
    @media print {
      body { padding: 20px; }
      @page { margin: 1cm; size: A4; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Tobi<span>Drive</span></div>
    <div class="ref">
      <span>Référence de réservation</span>
      <strong>${ref}</strong>
    </div>
  </div>

  <div class="badge">✓ Réservation confirmée</div>

  <div class="section">
    <div class="section-title">Itinéraire</div>
    <div class="route">
      <div class="route-row">
        <div class="dot dot-green"></div>
        <div>
          <div class="route-label">Départ — ${data.date_aller} à ${data.heure_aller}</div>
          <div class="route-text">${data.depart?.adresse ?? '—'}</div>
        </div>
      </div>
      <div class="route-row">
        <div class="dot dot-red"></div>
        <div>
          <div class="route-label">Arrivée${data.type_trajet === 'ROUND_TRIP' ? ' — Retour : ' + data.date_retour + ' à ' + data.heure_retour : ''}</div>
          <div class="route-text">${data.arrivee?.adresse ?? '—'}</div>
        </div>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Détails du trajet</div>
    <div class="row"><span class="label">Type de trajet</span><span class="value">${data.type_trajet === 'ONE_WAY' ? 'Aller simple' : 'Aller-retour'}</span></div>
    ${data.distance_km > 0 ? `<div class="row"><span class="label">Distance</span><span class="value">${data.distance_km.toFixed(1)} km</span></div>` : ''}
    ${data.duree_minutes > 0 ? `<div class="row"><span class="label">Durée estimée</span><span class="value">${formatDuration(data.duree_minutes)}</span></div>` : ''}
    ${vehicle ? `<div class="row"><span class="label">Véhicule</span><span class="value">${vehicle.nom}</span></div>` : ''}
    <div class="row"><span class="label">Passagers</span><span class="value">${data.passagers}</span></div>
    <div class="row"><span class="label">Bagages</span><span class="value">${data.bagages}</span></div>
    ${data.rehausseur > 0 ? `<div class="row"><span class="label">Réhausseur / Baby Seat</span><span class="value">${data.rehausseur}</span></div>` : ''}
    ${data.siege_auto_qty > 0 ? `<div class="row"><span class="label">Siège auto</span><span class="value">${data.siege_auto_qty}</span></div>` : ''}
    ${data.client_vol_train ? `<div class="row"><span class="label">N° vol / train</span><span class="value">${data.client_vol_train}</span></div>` : ''}
  </div>

  <div class="section">
    <div class="section-title">Client</div>
    <div class="row"><span class="label">Nom</span><span class="value">${data.client_prenom} ${data.client_nom}</span></div>
    <div class="row"><span class="label">Email</span><span class="value">${data.client_email}</span></div>
    <div class="row"><span class="label">Téléphone</span><span class="value">${data.client_telephone}</span></div>
    ${data.client_entreprise ? `<div class="row"><span class="label">Entreprise</span><span class="value">${data.client_entreprise}</span></div>` : ''}
    ${data.client_notes ? `<div class="row"><span class="label">Notes</span><span class="value">${data.client_notes}</span></div>` : ''}
  </div>

  ${options.length > 0 ? `
  <div class="section">
    <div class="section-title">Options</div>
    ${options.map((o) => `<div class="row"><span class="label">${o!.label}</span><span class="value">+${formatDevise(o!.prix, config.devise)}</span></div>`).join('')}
  </div>` : ''}

  <div class="section">
    <div class="section-title">Paiement</div>
    <div class="row"><span class="label">Mode</span><span class="value">${data.paiement_mode === 'DRIVER' ? 'Paiement au chauffeur' : 'Paiement en ligne'}</span></div>
    ${data.code_promo ? `<div class="row"><span class="label">Code promo</span><span class="value">${data.code_promo}</span></div>` : ''}
  </div>

  <div class="total">
    <div>
      <div class="total-label">Tarif estimé</div>
      ${data.type_trajet === 'ROUND_TRIP' ? '<div style="font-size:11px;opacity:0.5">Aller-retour (−10%)</div>' : ''}
    </div>
    <div class="total-amount">${formatDevise(data.tarif_total, config.devise)}</div>
  </div>

  <div class="footer">
    <p>Émis le ${date} à ${heure}</p>
    <p style="margin-top:6px">Ce reçu est fourni à titre indicatif. Le tarif définitif est communiqué par le chauffeur.</p>
    <p style="margin-top:8px; font-weight:600; color:#6B7280">Propulsé par Tobi Drive</p>
  </div>
</body>
</html>`

  const win = window.open('', '_blank', 'width=700,height=900')
  if (!win) return
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => {
    win.print()
  }, 400)
}
