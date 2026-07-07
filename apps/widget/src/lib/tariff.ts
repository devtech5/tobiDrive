import type { Vehicle } from '../types/vehicle'
import type { ExtraOption, FraisApproche } from '../types/widget-config'

interface TariffInput {
  vehicle: Vehicle
  distance_km: number
  duree_minutes: number
  options_ids: string[]
  options_extras: ExtraOption[]
  type_trajet: 'ONE_WAY' | 'ROUND_TRIP'
  rehausseur_qty?: number
  rehausseur_prix?: number
  siege_auto_qty?: number
  siege_auto_prix?: number
  depart?: { lat: number; lng: number } | null
  frais_approche?: FraisApproche | null
}

// Distance à vol d'oiseau entre deux points (km) — formule de Haversine
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// Frais d'approche : supplément par km lorsque le point de prise en charge est
// au-delà de la distance incluse depuis la zone de référence de l'opérateur.
export function calculateFraisApproche(
  depart: { lat: number; lng: number } | null | undefined,
  frais: FraisApproche | null | undefined
): number {
  if (!frais?.actif || !depart || frais.lat == null || frais.lng == null) return 0
  const distance = haversineKm(depart.lat, depart.lng, frais.lat, frais.lng)
  const surplus = distance - frais.distance_min
  return surplus > 0 ? Math.round(surplus * frais.prix_km) : 0
}

export function calculateTariff(input: TariffInput): number {
  const {
    vehicle, distance_km, duree_minutes: _duree_minutes, options_ids, options_extras, type_trajet,
    rehausseur_qty = 0, rehausseur_prix = 0, siege_auto_qty = 0, siege_auto_prix = 0,
    depart, frais_approche,
  } = input

  let tarif = vehicle.tarif_base

  if (vehicle.tarif_km) {
    tarif += distance_km * vehicle.tarif_km
  }

  if (vehicle.tarif_minimum && tarif < vehicle.tarif_minimum) {
    tarif = vehicle.tarif_minimum
  }

  const optionsCost = options_ids.reduce((acc, id) => {
    const opt = options_extras.find((o) => o.id === id)
    return acc + (opt?.prix ?? 0)
  }, 0)

  tarif += optionsCost
  tarif += rehausseur_qty * rehausseur_prix
  tarif += siege_auto_qty * siege_auto_prix
  tarif += calculateFraisApproche(depart, frais_approche)

  if (type_trajet === 'ROUND_TRIP') {
    tarif = tarif * 2 * 0.9
  }

  return Math.round(tarif)
}

export function formatDevise(amount: number, devise: string): string {
  if (devise === 'XOF' || devise === 'XAF') {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: devise,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: devise,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h${m.toString().padStart(2, '0')}` : `${h}h`
}
