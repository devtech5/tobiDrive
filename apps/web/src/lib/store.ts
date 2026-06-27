export type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE" | "MOTO" | "TRICYCLE" | "CAMIONNETTE";
export type DriverType = "CHAUFFEUR" | "LIVREUR";
export type DriverStatus = "DISPONIBLE" | "EN_COURSE" | "INDISPONIBLE" | "SUSPENDU";
export type BookingStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
export type TripSens = "ALLER" | "ALLER_RETOUR";
export type MajorationType = "MULTIPLICATEUR" | "AUGMENTATION";
export type PieceIdentite = "CNI" | "PASSPORT" | "CARTE_CONSULAIRE" | "PERMIS" | "AUTRE";

export interface Vehicle {
  id: string;
  nom: string;
  type: VehicleType;
  passagers: number;
  bagages: number;
  tarif_base: number;
  tarif_km: number;
  tarif_minimum: number;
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

export interface Forfait {
  id: string;
  nom: string;
  adresse_depart: string;
  adresse_arrivee: string;
  vehicule_id: string;
  vehicule: string;
  prix_fixe: number;
  prix_majoration: number;
  sens: TripSens;
  actif: boolean;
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
}

export type AccountType = "PARTICULAR" | "COMPANY";
export type PlanType    = "STARTER" | "PRO" | "ENTERPRISE";

export interface Tenant {
  nom:          string;
  email:        string;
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
  forfaits:   Forfait[];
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
    type:         "PARTICULAR",
    plan:         "STARTER",
    mode:         ["VTC"],
    widget_token: "",
  },
  vehicles: [
    { id: "v1", nom: "Berline Confort", type: "BERLINE", passagers: 4, bagages: 3, tarif_base: 2000, tarif_km: 500, tarif_minimum: 3000, actif: true, courses: 18 },
    { id: "v2", nom: "Van Business", type: "VAN", passagers: 7, bagages: 7, tarif_base: 3000, tarif_km: 700, tarif_minimum: 5000, actif: true, courses: 4 },
    { id: "v3", nom: "Limousine Prestige", type: "LIMOUSINE", passagers: 6, bagages: 4, tarif_base: 10000, tarif_km: 1500, tarif_minimum: 25000, actif: false, courses: 2 },
  ],
  drivers: [
    { id: "d1", prenom: "Kouamé", nom: "Bamba", telephone: "+225 07 45 67 89", email: "", type: "CHAUFFEUR", statut: "DISPONIBLE", note: 4.8, courses: 42, piece_identite: "CNI", adresse: "Cocody, Abidjan" },
    { id: "d2", prenom: "Yao", nom: "Koffi", telephone: "+225 05 23 45 67", email: "", type: "CHAUFFEUR", statut: "EN_COURSE", note: 4.6, courses: 28, piece_identite: "PERMIS", adresse: "Plateau, Abidjan" },
    { id: "d3", prenom: "Aminata", nom: "Diallo", telephone: "+225 01 98 76 54", email: "", type: "CHAUFFEUR", statut: "INDISPONIBLE", note: 4.9, courses: 63, piece_identite: "PASSPORT", adresse: "Marcory, Abidjan" },
    { id: "d4", prenom: "Ismaël", nom: "Touré", telephone: "+225 07 11 22 33", email: "", type: "CHAUFFEUR", statut: "DISPONIBLE", note: 4.5, courses: 15, piece_identite: "CNI", adresse: "Yopougon, Abidjan" },
  ],
  bookings: [
    { id: "TBD-X7K2P9", client_prenom: "Jean", client_nom: "Kouassi", client_telephone: "+225 07 12 34 56", trajet: "Aéroport FHB → Hotel Ivoire", depart: "Aéroport FHB", arrivee: "Hotel Ivoire", date: "15/07/2026 14:30", created_at: "12/07/2026 09:14", vehicule_id: "v1", vehicule: "Berline Confort", driver_id: "", chauffeur: "Non assigné", montant: 9200, devise: "FCFA", statut: "confirmed", passagers: 2, bagages: 2, rehausseur: 0, siege_auto_qty: 0, distance_km: 14, notes: "" },
    { id: "TBD-A3P1M2", client_prenom: "Marie", client_nom: "Diallo", client_telephone: "+225 05 98 76 54", trajet: "Cocody → Plateau", depart: "Cocody", arrivee: "Plateau", date: "14/07/2026 09:00", created_at: "11/07/2026 16:30", vehicule_id: "v1", vehicule: "Berline Confort", driver_id: "d1", chauffeur: "Kouamé B.", montant: 4500, devise: "FCFA", statut: "completed", passagers: 1, bagages: 0, rehausseur: 0, siege_auto_qty: 0, distance_km: 8, notes: "" },
    { id: "TBD-K9L4N7", client_prenom: "Kofi", client_nom: "Asante", client_telephone: "+233 24 567 890", trajet: "Marcory → Angré", depart: "Marcory", arrivee: "Angré", date: "14/07/2026 18:30", created_at: "13/07/2026 11:02", vehicule_id: "v2", vehicule: "Van Business", driver_id: "", chauffeur: "Non assigné", montant: 6200, devise: "FCFA", statut: "confirmed", passagers: 3, bagages: 4, rehausseur: 1, siege_auto_qty: 0, distance_km: 12, notes: "" },
    { id: "TBD-B2Q8R5", client_prenom: "Fatou", client_nom: "Camara", client_telephone: "+221 77 123 45 67", trajet: "Yopougon → Bingerville", depart: "Yopougon", arrivee: "Bingerville", date: "13/07/2026 11:00", created_at: "10/07/2026 08:45", vehicule_id: "v1", vehicule: "Berline Confort", driver_id: "", chauffeur: "—", montant: 12800, devise: "FCFA", statut: "cancelled", passagers: 2, bagages: 1, rehausseur: 0, siege_auto_qty: 0, distance_km: 24, notes: "" },
    { id: "TBD-P5M3X1", client_prenom: "Ababacar", client_nom: "Touré", client_telephone: "+225 01 23 45 67", trajet: "Zone 4 → Aéroport FHB", depart: "Zone 4", arrivee: "Aéroport FHB", date: "12/07/2026 06:00", created_at: "09/07/2026 20:15", vehicule_id: "v3", vehicule: "Limousine Prestige", driver_id: "d2", chauffeur: "Yao K.", montant: 28000, devise: "FCFA", statut: "completed", passagers: 1, bagages: 0, rehausseur: 0, siege_auto_qty: 1, distance_km: 18, notes: "" },
  ],
  forfaits: [
    { id: "f1", nom: "Aéroport → Plateau", adresse_depart: "Aéroport FHB, Abidjan", adresse_arrivee: "Plateau, Abidjan", vehicule_id: "v1", vehicule: "Berline Confort", prix_fixe: 8000, prix_majoration: 12000, sens: "ALLER", actif: true },
    { id: "f2", nom: "Aéroport → Plateau", adresse_depart: "Aéroport FHB, Abidjan", adresse_arrivee: "Plateau, Abidjan", vehicule_id: "v2", vehicule: "Van Business", prix_fixe: 12000, prix_majoration: 18000, sens: "ALLER_RETOUR", actif: true },
    { id: "f3", nom: "Cocody → Aéroport", adresse_depart: "Cocody, Abidjan", adresse_arrivee: "Aéroport FHB, Abidjan", vehicule_id: "v1", vehicule: "Berline Confort", prix_fixe: 7500, prix_majoration: 11000, sens: "ALLER", actif: true },
    { id: "f4", nom: "Plateau → Angré", adresse_depart: "Plateau, Abidjan", adresse_arrivee: "Angré, Abidjan", vehicule_id: "v3", vehicule: "Limousine Prestige", prix_fixe: 25000, prix_majoration: 35000, sens: "ALLER_RETOUR", actif: false },
  ],
  majorations: [
    { id: "m1", nom: "Nuit", heure_debut: "20:00", heure_fin: "07:00", jours: [0,1,2,3,4,5,6], type: "MULTIPLICATEUR", valeur: 1.5, vehicule_id: "ALL", vehicule: "Tous les véhicules", actif: true },
    { id: "m2", nom: "Weekend", heure_debut: "00:01", heure_fin: "23:59", jours: [5,6], type: "MULTIPLICATEUR", valeur: 1.3, vehicule_id: "ALL", vehicule: "Tous les véhicules", actif: true },
    { id: "m3", nom: "Heure de pointe matin", heure_debut: "07:00", heure_fin: "09:30", jours: [0,1,2,3,4], type: "AUGMENTATION", valeur: 1500, vehicule_id: "v1", vehicule: "Berline Confort", actif: true },
    { id: "m4", nom: "Heure de pointe soir", heure_debut: "17:00", heure_fin: "19:30", jours: [0,1,2,3,4], type: "AUGMENTATION", valeur: 1500, vehicule_id: "v1", vehicule: "Berline Confort", actif: false },
  ],
  settings: {
    nom_organisation: "", logo_url: "",
    url_site: "", titre: "Réservez votre VTC", timezone: "Africa/Abidjan",
    devise: "XOF", pays: "CI", couleur_principale: "#0F172A",
    couleur_boutons: "#2563EB", couleur_icones: "#2563EB",
    paiement_chauffeur: true, paiement_en_ligne: false,
  },
};
