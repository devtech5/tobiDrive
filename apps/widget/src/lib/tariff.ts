import type { Vehicle } from '../types/vehicle'
import type { ExtraOption } from '../types/widget-config'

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
}

export function calculateTariff(input: TariffInput): number {
  const {
    vehicle, distance_km, duree_minutes: _duree_minutes, options_ids, options_extras, type_trajet,
    rehausseur_qty = 0, rehausseur_prix = 0, siege_auto_qty = 0, siege_auto_prix = 0,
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
