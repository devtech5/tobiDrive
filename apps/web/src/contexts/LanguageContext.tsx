"use client";
import { createContext, useContext, useState, useEffect, ReactNode } from "react";

export type Lang = "fr" | "en";

const T = {
  fr: {
    // Navigation
    nav_dashboard:    "Tableau de bord",
    nav_reservations: "Réservations",
    nav_vehicules:    "Véhicules",
    nav_chauffeurs:   "Chauffeurs",
    nav_forfaits:     "Forfaits",
    nav_majorations:  "Majorations",
    nav_rapport:      "Rapport",
    nav_widget:       "Liens de réservation",
    nav_parametres:   "Paramètres",
    nav_signout:      "Se déconnecter",
    // Page titles
    title_dashboard:    "Tableau de bord",
    sub_dashboard:      "Vue d'ensemble de votre activité",
    title_reservations: "Réservations",
    sub_reservations:   "Gérez toutes les réservations de votre flotte",
    title_vehicules:    "Véhicules",
    sub_vehicules:      "Gérez votre flotte de véhicules",
    title_chauffeurs:   "Chauffeurs & Livreurs",
    sub_chauffeurs:     "Gérez vos chauffeurs et livreurs",
    title_forfaits:     "Forfaits",
    sub_forfaits:       "Définissez des prix fixes pour des trajets spécifiques",
    title_majorations:  "Majorations",
    sub_majorations:    "Appliquez des surcoûts sur certaines plages horaires",
    title_rapport:      "Rapport",
    sub_rapport:        "Analysez vos performances et revenus",
    title_widget:       "Liens de réservation",
    sub_widget:         "Partagez votre lien de réservation avec vos clients",
    title_parametres:   "Paramètres",
    sub_parametres:     "Configurez votre module de réservation",
    title_abonnement:   "Abonnement",
    sub_abonnement:     "Gérez votre plan et votre facturation",
    // Common actions
    btn_new:     "Nouveau",
    btn_cancel:  "Annuler",
    btn_save:    "Enregistrer",
    btn_edit:    "Modifier",
    btn_delete:  "Supprimer",
    btn_confirm: "Confirmer",
    btn_create:  "Créer",
    btn_add:     "Ajouter",
    btn_close:   "Fermer",
    btn_activate: "Activer",
    btn_deactivate: "Désactiver",
    // Vehicles
    lbl_vehicle:       "Véhicule",
    lbl_vehicle_name:  "Nom du véhicule",
    lbl_type:          "Type",
    lbl_passengers:    "Passagers max",
    lbl_luggage:       "Bagages max",
    lbl_base_rate:     "Tarif de base",
    lbl_km_rate:       "Tarif / km",
    lbl_min_rate:      "Tarif minimum",
    lbl_example:       "Exemple pour 10 km",
    lbl_min_applied:   "tarif minimum appliqué",
    // Drivers
    lbl_firstname:  "Prénom",
    lbl_lastname:   "Nom",
    lbl_phone:      "Téléphone",
    lbl_email:      "Email",
    lbl_license:    "Numéro de licence",
    lbl_driver_type: "Type",
    lbl_zone:       "Zone / Secteur",
    lbl_status:     "Statut",
    // Bookings
    lbl_departure:  "Adresse de départ",
    lbl_arrival:    "Adresse d'arrivée",
    lbl_date:       "Date",
    lbl_amount:     "Montant",
    lbl_driver:     "Chauffeur",
    lbl_client:     "Client",
    lbl_distance:   "Distance",
    lbl_duration:   "Durée",
    // Forfaits
    lbl_fixed_price:   "Prix fixe",
    lbl_surcharge_price: "Prix majoré",
    lbl_direction:     "Sens du trajet",
    lbl_one_way:       "Aller simple",
    lbl_both_ways:     "Dans les deux sens",
    lbl_active:        "Actif",
    // Status labels
    status_pending:     "En attente",
    status_confirmed:   "Confirmée",
    status_in_progress: "En cours",
    status_completed:   "Terminée",
    status_cancelled:   "Annulée",
    status_available:   "Disponible",
    status_on_trip:     "En course",
    status_unavailable: "Indisponible",
    status_suspended:   "Suspendu",
    // Dashboard stats
    stat_revenue:         "Revenu total",
    stat_bookings:        "Réservations",
    stat_vehicles:        "Véhicules actifs",
    stat_drivers:         "Chauffeurs actifs",
    chart_revenue:        "Évolution des revenus",
    chart_by_vehicle:     "Performance par véhicule",
    // Notifications
    notif_title:    "Notifications",
    notif_empty:    "Aucune notification",
    notif_read_all: "Tout lire",
    notif_see_all:  "Voir toutes les réservations",
    // Settings
    lbl_site_url:    "URL de votre site",
    lbl_form_title:  "Titre du formulaire",
    lbl_timezone:    "Fuseau horaire",
    lbl_currency:    "Devise",
    lbl_main_color:  "Couleur principale",
    lbl_btn_color:   "Couleur boutons",
    lbl_icon_color:  "Couleur icônes",
    lbl_preview:     "Aperçu",
    lbl_reserve:     "Réserver",
    lbl_payments:    "Paiements acceptés",
    lbl_pay_driver:  "Paiement au chauffeur",
    lbl_pay_driver_desc: "Espèces ou mobile money directement au chauffeur",
    lbl_pay_online:  "Paiement en ligne",
    lbl_pay_online_desc: "Stripe — carte bancaire sécurisée (nécessite configuration Stripe)",
    btn_save_settings: "Enregistrer les paramètres",
    lbl_unsaved:     "Modifications non enregistrées",
    // Search
    search_placeholder: "Chercher une réservation, client…",
    search_type:        "Tapez pour rechercher…",
    search_empty:       "Aucun résultat pour",
    // Empty states
    empty_vehicles:   "Aucun véhicule. Ajoutez-en un pour commencer.",
    empty_drivers:    "Aucun chauffeur. Ajoutez-en un pour commencer.",
    empty_bookings:   "Aucune réservation pour le moment.",
    empty_forfaits:   "Aucun forfait. Créez-en un pour définir des prix fixes.",
    // Profile
    lbl_profile:      "Mon profil",
    lbl_subscription: "Abonnement",
  },
  en: {
    nav_dashboard:    "Dashboard",
    nav_reservations: "Bookings",
    nav_vehicules:    "Vehicles",
    nav_chauffeurs:   "Drivers",
    nav_forfaits:     "Flat rates",
    nav_majorations:  "Surcharges",
    nav_rapport:      "Report",
    nav_widget:       "Booking links",
    nav_parametres:   "Settings",
    nav_signout:      "Sign out",
    title_dashboard:    "Dashboard",
    sub_dashboard:      "Overview of your activity",
    title_reservations: "Bookings",
    sub_reservations:   "Manage all bookings for your fleet",
    title_vehicules:    "Vehicles",
    sub_vehicules:      "Manage your vehicle fleet",
    title_chauffeurs:   "Drivers",
    sub_chauffeurs:     "Manage your drivers and riders",
    title_forfaits:     "Flat rates",
    sub_forfaits:       "Set fixed prices for specific routes",
    title_majorations:  "Surcharges",
    sub_majorations:    "Apply surcharges on specific time slots",
    title_rapport:      "Report",
    sub_rapport:        "Analyze your performance and revenue",
    title_widget:       "Booking links",
    sub_widget:         "Share your booking link with your clients",
    title_parametres:   "Settings",
    sub_parametres:     "Configure your booking module",
    title_abonnement:   "Subscription",
    sub_abonnement:     "Manage your plan and billing",
    btn_new:     "New",
    btn_cancel:  "Cancel",
    btn_save:    "Save",
    btn_edit:    "Edit",
    btn_delete:  "Delete",
    btn_confirm: "Confirm",
    btn_create:  "Create",
    btn_add:     "Add",
    btn_close:   "Close",
    btn_activate: "Activate",
    btn_deactivate: "Deactivate",
    lbl_vehicle:       "Vehicle",
    lbl_vehicle_name:  "Vehicle name",
    lbl_type:          "Type",
    lbl_passengers:    "Max passengers",
    lbl_luggage:       "Max luggage",
    lbl_base_rate:     "Base rate",
    lbl_km_rate:       "Rate per km",
    lbl_min_rate:      "Minimum rate",
    lbl_example:       "Example for 10 km",
    lbl_min_applied:   "minimum rate applied",
    lbl_firstname:  "First name",
    lbl_lastname:   "Last name",
    lbl_phone:      "Phone",
    lbl_email:      "Email",
    lbl_license:    "License number",
    lbl_driver_type: "Type",
    lbl_zone:       "Zone / Area",
    lbl_status:     "Status",
    lbl_departure:  "Departure address",
    lbl_arrival:    "Arrival address",
    lbl_date:       "Date",
    lbl_amount:     "Amount",
    lbl_driver:     "Driver",
    lbl_client:     "Client",
    lbl_distance:   "Distance",
    lbl_duration:   "Duration",
    lbl_fixed_price:   "Fixed price",
    lbl_surcharge_price: "Peak price",
    lbl_direction:     "Trip direction",
    lbl_one_way:       "One way",
    lbl_both_ways:     "Both ways",
    lbl_active:        "Active",
    status_pending:     "Pending",
    status_confirmed:   "Confirmed",
    status_in_progress: "In progress",
    status_completed:   "Completed",
    status_cancelled:   "Cancelled",
    status_available:   "Available",
    status_on_trip:     "On trip",
    status_unavailable: "Unavailable",
    status_suspended:   "Suspended",
    stat_revenue:         "Total revenue",
    stat_bookings:        "Bookings",
    stat_vehicles:        "Active vehicles",
    stat_drivers:         "Active drivers",
    chart_revenue:        "Revenue trend",
    chart_by_vehicle:     "Performance by vehicle",
    notif_title:    "Notifications",
    notif_empty:    "No notifications",
    notif_read_all: "Mark all read",
    notif_see_all:  "See all bookings",
    lbl_site_url:    "Your website URL",
    lbl_form_title:  "Form title",
    lbl_timezone:    "Timezone",
    lbl_currency:    "Currency",
    lbl_main_color:  "Main color",
    lbl_btn_color:   "Button color",
    lbl_icon_color:  "Icon color",
    lbl_preview:     "Preview",
    lbl_reserve:     "Book now",
    lbl_payments:    "Accepted payments",
    lbl_pay_driver:  "Pay the driver",
    lbl_pay_driver_desc: "Cash or mobile money directly to the driver",
    lbl_pay_online:  "Online payment",
    lbl_pay_online_desc: "Stripe — secure card payment (requires Stripe setup)",
    btn_save_settings: "Save settings",
    lbl_unsaved:     "Unsaved changes",
    search_placeholder: "Search a booking, client…",
    search_type:        "Type to search…",
    search_empty:       "No results for",
    empty_vehicles:   "No vehicles. Add one to get started.",
    empty_drivers:    "No drivers. Add one to get started.",
    empty_bookings:   "No bookings yet.",
    empty_forfaits:   "No flat rates. Create one to set fixed prices.",
    lbl_profile:      "My profile",
    lbl_subscription: "Subscription",
  },
} as const;

export type TKey = keyof typeof T.fr;

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TKey) => string;
}

const LangContext = createContext<LangCtx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  useEffect(() => {
    const stored = localStorage.getItem("tobidrive_lang") as Lang | null;
    if (stored === "fr" || stored === "en") setLangState(stored);
  }, []);

  function setLang(l: Lang) {
    setLangState(l);
    localStorage.setItem("tobidrive_lang", l);
  }

  function t(key: TKey): string {
    return (T[lang] as Record<string, string>)[key] ?? (T.fr as Record<string, string>)[key] ?? key;
  }

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be inside LanguageProvider");
  return ctx;
}
