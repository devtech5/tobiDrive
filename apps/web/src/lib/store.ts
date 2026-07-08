// Convertit une date affichée "dd/mm/yyyy hh:mm" (format du formulaire réservations) en Date réelle.
export function parseBookingDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const [datePart, timePart] = dateStr.split(" ");
  const parts = datePart.split("/");
  if (parts.length !== 3) return null;
  const [dd, mm, yyyy] = parts;
  const [hh, min] = (timePart || "00:00").split(":");
  return new Date(+yyyy, +mm - 1, +dd, +hh, +min);
}

export type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE" | "MOTO" | "TRICYCLE" | "CAMIONNETTE";
export type DriverType = "CHAUFFEUR" | "LIVREUR";
export type DriverStatus = "DISPONIBLE" | "EN_COURSE" | "INDISPONIBLE" | "SUSPENDU";
export type BookingStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
export type MajorationType = "MULTIPLICATEUR" | "AUGMENTATION";
export type PieceIdentite = "CNI" | "PASSPORT" | "CARTE_CONSULAIRE" | "PERMIS" | "AUTRE";

export interface Vehicle {
  id: string;
  nom: string;
  type: VehicleType;
  passagers: number;
  bagages: number;
  tarif_km: number;
  actif: boolean;
  courses: number;
}

export interface Driver {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  email: string;
  type: DriverType;
  statut: DriverStatus;
  note: number;
  courses: number;
  piece_identite: PieceIdentite;
  adresse: string;
}

export interface Booking {
  id: string;
  client_prenom: string;
  client_nom: string;
  client_telephone: string;
  trajet: string;
  depart: string;
  arrivee: string;
  depart_lat?: number;
  depart_lng?: number;
  arrivee_lat?: number;
  arrivee_lng?: number;
  date: string;
  created_at: string;
  vehicule_id: string;
  vehicule: string;
  driver_id: string;
  chauffeur: string;
  montant: number;
  devise: string;
  statut: BookingStatus;
  passagers: number;
  bagages: number;
  rehausseur: number;
  siege_auto_qty: number;
  distance_km: number;
  notes: string;
}

export interface Majoration {
  id: string;
  nom: string;
  heure_debut: string;
  heure_fin: string;
  jours: number[];
  type: MajorationType;
  valeur: number;
  vehicule_id: string;
  vehicule: string;
  actif: boolean;
}

export interface Settings {
  nom_organisation: string;
  logo_url: string;
  url_site: string;
  titre: string;
  timezone: string;
  devise: string;
  pays: string;
  couleur_principale: string;
  couleur_boutons: string;
  couleur_icones: string;
  paiement_chauffeur: boolean;
  paiement_en_ligne: boolean;
  mode_vacances: boolean;
  msg_mode_vacances: string;
  rehausseur_max: number;
  rehausseur_prix: number;
  siege_auto_max: number;
  siege_auto_prix: number;
  distance_min_km: number | null;
  distance_max_km: number | null;
  frais_approche: FraisApproche | null;
}

export interface FraisApproche {
  actif: boolean;
  ville: string;
  lat: number | null;
  lng: number | null;
  prix_km: number;
  distance_min: number;
}

export type AccountType = "PARTICULAR" | "COMPANY";
export type PlanType    = "STARTER" | "PRO" | "ENTERPRISE";

export interface Tenant {
  nom:          string;
  email:        string;
  telephone:    string | null;
  type:         AccountType;
  plan:         PlanType;
  mode:         string[];
  widget_token: string;
}

export interface StoreData {
  tenant:     Tenant;
  vehicles:   Vehicle[];
  drivers:    Driver[];
  bookings:   Booking[];
  majorations: Majoration[];
  settings:   Settings;
}

export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export const VEHICLE_EMOJIS: Record<VehicleType, string> = {
  BERLINE: "🚗", VAN: "🚐", LIMOUSINE: "🚙", MOTO: "🏍️", TRICYCLE: "🛺", CAMIONNETTE: "🚚",
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  BERLINE: "Berline", VAN: "Van", LIMOUSINE: "Limousine",
  MOTO: "Moto 2 roues", TRICYCLE: "Tricycle / Moto 3 roues", CAMIONNETTE: "Camionnette",
};

export const DRIVER_STATUS_CONFIG: Record<DriverStatus, { label: string; class: string }> = {
  DISPONIBLE: { label: "Disponible", class: "bg-emerald-50 text-emerald-700" },
  EN_COURSE: { label: "En course", class: "bg-blue-50 text-blue-700" },
  INDISPONIBLE: { label: "Indisponible", class: "bg-gray-100 text-gray-500" },
  SUSPENDU: { label: "Suspendu", class: "bg-red-50 text-red-700" },
};

export const BOOKING_STATUS_CONFIG: Record<BookingStatus, { label: string; class: string }> = {
  pending: { label: "En attente", class: "bg-amber-50 text-amber-700 border-amber-200" },
  confirmed: { label: "Confirmée", class: "bg-blue-50 text-blue-700 border-blue-200" },
  in_progress: { label: "En cours", class: "bg-violet-50 text-violet-700 border-violet-200" },
  completed: { label: "Terminée", class: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Annulée", class: "bg-red-50 text-red-700 border-red-200" },
};

export const PIECE_IDENTITE_LABELS: Record<PieceIdentite, string> = {
  CNI: "Carte Nationale d'Identité (CNI)",
  PASSPORT: "Passeport",
  CARTE_CONSULAIRE: "Carte Consulaire",
  PERMIS: "Permis de conduire",
  AUTRE: "Autre document",
};

export const INITIAL_DATA: StoreData = {
  tenant: {
    nom:          "",
    email:        "",
    telephone:    null,
    type:         "PARTICULAR",
    plan:         "STARTER",
    mode:         ["VTC"],
    widget_token: "",
  },
  vehicles:    [],
  drivers:     [],
  bookings:    [],
  majorations: [],
  settings: {
    nom_organisation: "", logo_url: "",
    url_site: "", titre: "Réservez votre VTC", timezone: "Africa/Abidjan",
    devise: "XOF", pays: "CI", couleur_principale: "#0F172A",
    couleur_boutons: "#2563EB", couleur_icones: "#2563EB",
    paiement_chauffeur: true, paiement_en_ligne: false,
    mode_vacances: false, msg_mode_vacances: "",
    rehausseur_max: 3, rehausseur_prix: 0,
    siege_auto_max: 3, siege_auto_prix: 0,
    distance_min_km: null, distance_max_km: null,
    frais_approche: null,
  },
};
