import type { Vehicle } from '../types/vehicle'
import type { ExtraOption, FraisApproche, Forfait } from '../types/widget-config'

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
  arrivee?: { lat: number; lng: number } | null
  frais_approche?: FraisApproche | null
  forfaits?: Forfait[]
}

// Tolérance par défaut si un forfait n'a pas (encore) de rayon défini — même lieu à quelques centaines de mètres près.
const DEFAULT_FORFAIT_MATCH_RADIUS_KM = 1.5

// Cherche un forfait actif correspondant au véhicule et au trajet (dans le bon sens, ou dans les deux si sens = "BOTH").
// Le rayon de tolérance est propre à chaque forfait (rayon_km) — un point précis (aéroport) garde un rayon serré,
// tandis qu'un forfait couvrant une ville entière (ex. "Paris") peut être élargi pour matcher n'importe quelle adresse de la zone.
export function findMatchingForfait(
  forfaits: Forfait[] | undefined,
  vehicleId: string,
  depart: { lat: number; lng: number } | null | undefined,
  arrivee: { lat: number; lng: number } | null | undefined,
): Forfait | null {
  if (!forfaits?.length || !depart || !arrivee) return null

  const near = (a: { lat: number; lng: number }, lat: number, lng: number, radiusKm: number) =>
    haversineKm(a.lat, a.lng, lat, lng) <= radiusKm

  return forfaits.find(f => {
    // Un forfait doit être lié à un véhicule précis — jamais de correspondance "tous véhicules".
    if (!f.vehicle_id || f.vehicle_id !== vehicleId) return false
    const radiusKm = f.rayon_km ?? DEFAULT_FORFAIT_MATCH_RADIUS_KM
    const memeSens  = near(depart, f.depart_lat, f.depart_lng, radiusKm) && near(arrivee, f.arrivee_lat, f.arrivee_lng, radiusKm)
    const sensInverse = f.sens === 'BOTH' && near(depart, f.arrivee_lat, f.arrivee_lng, radiusKm) && near(arrivee, f.depart_lat, f.depart_lng, radiusKm)
    return memeSens || sensInverse
  }) ?? null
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
    depart, arrivee, frais_approche, forfaits,
  } = input

  // Un forfait correspondant fige le prix du trajet — plus de calcul au kilométrage, options ou frais d'approche —
  // mais le réhausseur/siège auto restent des suppléments physiques réels et s'ajoutent quand même au prix fixe.
  const forfait = findMatchingForfait(forfaits, vehicle.id, depart, arrivee)
  if (forfait) return Math.round(forfait.prix + rehausseur_qty * rehausseur_prix + siege_auto_qty * siege_auto_prix)

  // Tarif au kilométrage uniquement — plus de tarif de base ni de tarif minimum.
  let tarif = distance_km * vehicle.tarif_km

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
