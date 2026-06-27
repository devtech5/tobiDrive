export type TripType = 'ONE_WAY' | 'ROUND_TRIP'
export type PaymentMode = 'ONLINE' | 'DRIVER'

export interface PlaceResult {
  adresse: string
  lat: number
  lng: number
}

export interface SiegeAuto {
  type: 'bebe' | 'rehausseur'
  quantite: number
}

export interface PMR {
  fauteuil: boolean
  aide: boolean
  siege_adapte: boolean
}

export interface BookingFormData {
  // Étape 1 — Trajet
  depart: PlaceResult | null
  arrivee: PlaceResult | null
  type_trajet: TripType
  date_aller: string
  heure_aller: string
  date_retour: string
  heure_retour: string
  vehicle_id: string
  passagers: number
  bagages: number
  siege_auto: SiegeAuto | null
  pmr: PMR | null
  options: string[]
  code_promo: string
  rehausseur: number
  siege_auto_qty: number

  // Étape 2 — Estimation (calculé)
  distance_km: number
  duree_minutes: number
  tarif_total: number

  // Étape 3 — Client
  client_prenom: string
  client_nom: string
  client_email: string
  client_telephone: string
  client_entreprise: string
  client_notes: string
  client_vol_train: string
  paiement_mode: PaymentMode
}

export type BookingStep = 1 | 2 | 3 | 4
