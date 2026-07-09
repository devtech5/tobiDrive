import type { Vehicle } from './vehicle'

export interface WidgetTheme {
  couleur_principale: string
  couleur_bouton: string
  couleur_icones: string
  couleur_texte: string
  couleur_fond: string
  police: string
}

export interface ExtraOption {
  id: string
  label: string
  prix: number
  description?: string
}

export interface MapCenter {
  lat: number
  lng: number
  zoom: number
}

export interface FraisApproche {
  actif: boolean
  ville: string
  lat: number | null
  lng: number | null
  prix_km: number
  distance_min: number
}

export interface Forfait {
  id: string
  vehicle_id: string
  depart_lat: number
  depart_lng: number
  arrivee_lat: number
  arrivee_lng: number
  prix: number
  sens: string
  rayon_km: number
}

export interface WidgetConfig {
  token: string
  api_url?: string
  titre: string
  logo_url?: string
  theme: WidgetTheme
  vehicles: Vehicle[]
  options_extras: ExtraOption[]
  google_maps_key: string
  afficher_carte: boolean
  devise: string
  paiement_chauffeur: boolean
  paiement_en_ligne: boolean
  delai_reservation_minutes: number
  remove_branding?: boolean
  country_code?: string
  map_center?: MapCenter
  rehausseur_max: number
  rehausseur_prix: number
  siege_auto_max: number
  siege_auto_prix: number
  distance_min_km?: number | null
  distance_max_km?: number | null
  frais_approche?: FraisApproche | null
  forfaits?: Forfait[]
}
