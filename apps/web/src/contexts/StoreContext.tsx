"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  StoreData, Vehicle, Driver, Booking, Forfait, Majoration, Settings, Tenant,
  INITIAL_DATA, BookingStatus, DriverStatus,
} from "@/lib/store";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string | Date | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const dd  = String(d.getDate()).padStart(2, "0");
  const mm  = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh  = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

// API status uses UPPER_CASE, frontend uses lower_case
function toFrontendStatus(s: string): BookingStatus {
  return s.toLowerCase().replace("_", "_") as BookingStatus;
}
function toApiStatus(s: BookingStatus): string {
  return s.toUpperCase();
}

// ─── Adapters: API → Frontend types ──────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptVehicle(v: any): Vehicle {
  return {
    id:            v.id,
    nom:           v.nom,
    type:          v.type,
    passagers:     v.passagers ?? 0,
    bagages:       v.bagages   ?? 0,
    tarif_base:    v.tarif_base    ?? 0,
    tarif_km:      v.tarif_km      ?? 0,
    tarif_minimum: v.tarif_minimum ?? 0,
    actif:         v.actif ?? true,
    courses:       v._count?.bookings ?? 0,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptDriver(d: any): Driver {
  return {
    id:             d.id,
    prenom:         d.prenom,
    nom:            d.nom,
    telephone:      d.telephone,
    email:          d.email ?? "",
    type:           d.type  ?? "CHAUFFEUR",
    statut:         d.statut ?? "DISPONIBLE",
    note:           d.note_moyenne ?? 0,
    courses:        d.nb_courses   ?? 0,
    piece_identite: "CNI",
    adresse:        "",
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptBooking(b: any): Booking {
  const depart  = b.depart_adresse  ?? "";
  const arrivee = b.arrivee_adresse ?? "";
  return {
    id:               b.id,
    client_prenom:    b.client_prenom,
    client_nom:       b.client_nom,
    client_telephone: b.client_telephone ?? "",
    trajet:           `${depart} → ${arrivee}`,
    depart,
    arrivee,
    date:             fmtDate(b.date_aller),
    created_at:       fmtDate(b.created_at),
    vehicule_id:      b.vehicle_id ?? b.vehicule_id ?? "",
    vehicule:         b.vehicle?.nom ?? b.vehicule ?? "",
    driver_id:        b.driver_id ?? "",
    chauffeur:        b.driver ? `${b.driver.prenom} ${b.driver.nom[0]}.` : (b.driver_id ? "Assigné" : "Non assigné"),
    montant:          b.tarif_total ?? b.montant ?? 0,
    devise:           b.devise      ?? "XOF",
    statut:           toFrontendStatus(b.statut),
    passagers:        b.passagers   ?? 1,
    bagages:          b.bagages     ?? 0,
    rehausseur:       (b.siege_auto as { rehausseur?: number } | null)?.rehausseur ?? 0,
    siege_auto_qty:   (b.siege_auto as { siege_auto?: number } | null)?.siege_auto ?? 0,
    distance_km:      b.distance_km ?? 0,
    notes:            b.client_notes ?? b.notes ?? "",
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptForfait(f: any): Forfait {
  return {
    id:              f.id,
    nom:             f.nom,
    adresse_depart:  f.depart  ?? "",
    adresse_arrivee: f.arrivee ?? "",
    vehicule_id:     f.vehicle_id ?? "ALL",
    vehicule:        f.vehicle?.nom ?? "Tous les véhicules",
    prix_fixe:       f.prix ?? 0,
    prix_majoration: f.prix_majoration ?? 0,
    sens:            f.sens === "BOTH" ? "ALLER_RETOUR" : "ALLER",
    actif:           f.actif ?? true,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptMajoration(m: any): Majoration {
  return {
    id:          m.id,
    nom:         m.nom,
    heure_debut: m.heure_debut ?? "",
    heure_fin:   m.heure_fin   ?? "",
    jours:       m.jours       ?? [],
    type:        m.type        ?? "MULTIPLICATEUR",
    valeur:      m.valeur      ?? 0,
    vehicule_id: m.vehicle_id  ?? "ALL",
    vehicule:    "Tous les véhicules",
    actif:       m.actif       ?? true,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeCurrency(raw: string | null | undefined): string {
  if (!raw) return "XOF";
  // Handle legacy format "EUR — Euro" stored before the fix
  return raw.split(" — ")[0].trim();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function adaptTenant(t: any): Tenant {
  return {
    nom:          t.nom          ?? "",
    email:        t.email        ?? "",
    telephone:    t.telephone    ?? null,
    type:         t.type         ?? "PARTICULAR",
    plan:         t.plan         ?? "STARTER",
    mode:         t.mode         ?? ["VTC"],
    widget_token: t.widget_token ?? "",
  };
}

function adaptSettings(s: any, tenantNom?: string): Settings {
  return {
    nom_organisation:   s.nom_organisation ?? tenantNom ?? "",
    logo_url:           s.logo_url         ?? "",
    url_site:           s.url_site         ?? "",
    titre:              s.titre            ?? "Réservez votre VTC",
    timezone:           s.timezone         ?? "Africa/Abidjan",
    devise:             normalizeCurrency(s.devise),
    pays:               s.pays ?? "CI",
    couleur_principale: s.couleur_principale ?? "#0F172A",
    couleur_boutons:    s.couleur_bouton   ?? "#2563EB",
    couleur_icones:     s.couleur_icones   ?? "#2563EB",
    paiement_chauffeur: s.paiement_chauffeur ?? true,
    paiement_en_ligne:  s.paiement_en_ligne  ?? false,
    mode_vacances:      s.mode_vacances      ?? false,
    msg_mode_vacances:  s.msg_mode_vacances  ?? "",
    rehausseur_max:     s.rehausseur_max     ?? 3,
    rehausseur_prix:    s.rehausseur_prix    ?? 0,
    siege_auto_max:     s.siege_auto_max     ?? 3,
    siege_auto_prix:    s.siege_auto_prix    ?? 0,
    distance_min_km:    s.distance_min_km    ?? null,
    distance_max_km:    s.distance_max_km    ?? null,
    frais_approche:     s.frais_approche     ?? null,
  };
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function api<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...opts, headers: { "Content-Type": "application/json", ...opts?.headers } });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<T>;
}

// ─── Context type ─────────────────────────────────────────────────────────────

interface StoreContextType {
  data:    StoreData;
  loading: boolean;
  refresh: () => Promise<void>;
  addVehicle:    (v: Omit<Vehicle, "id" | "courses">) => Promise<void>;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
  toggleVehicle: (id: string) => Promise<void>;
  addDriver:          (d: Omit<Driver, "id" | "note" | "courses">) => Promise<void>;
  updateDriver:       (id: string, updates: Partial<Driver>) => Promise<void>;
  deleteDriver:       (id: string) => Promise<void>;
  updateDriverStatus: (id: string, statut: DriverStatus) => Promise<void>;
  addBooking:          (b: Omit<Booking, "id">) => Promise<void>;
  updateBooking:       (id: string, updates: Partial<Booking>) => Promise<void>;
  deleteBooking:       (id: string) => Promise<void>;
  updateBookingStatus: (id: string, statut: BookingStatus) => Promise<void>;
  assignDriver:        (bookingId: string, driverId: string) => Promise<void>;
  addForfait:      (f: Omit<Forfait, "id">) => Promise<void>;
  updateForfait:   (id: string, updates: Partial<Forfait>) => Promise<void>;
  deleteForfait:   (id: string) => Promise<void>;
  toggleForfait:   (id: string) => Promise<void>;
  duplicateForfait:(id: string) => Promise<void>;
  addMajoration:    (m: Omit<Majoration, "id">) => Promise<void>;
  updateMajoration: (id: string, updates: Partial<Majoration>) => Promise<void>;
  deleteMajoration: (id: string) => Promise<void>;
  toggleMajoration: (id: string) => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
}

const StoreContext = createContext<StoreContextType | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function StoreProvider({ children }: { children: ReactNode }) {
  const { isLoaded: authLoaded, isSignedIn } = useAuth();
  const [data, setData]       = useState<StoreData>(INITIAL_DATA);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);

      // Un utilisateur authentifié Clerk sans tenant (onboarding jamais terminé,
      // navigation directe vers /dashboard, etc.) doit repartir sur l'onboarding
      // plutôt que de voir un dashboard vide avec une erreur générique.
      const meProbe = await fetch("/api/me");
      if (meProbe.status === 404) {
        window.location.href = "/onboarding";
        return;
      }
      if (!meProbe.ok) throw new Error(await meProbe.text());
      const meRes = (await meProbe.json()) as { tenant: unknown };

      const [vehicles, drivers, bookings, forfaits, majorations, settings] = await Promise.all([
        api<unknown[]>("/api/vehicles"),
        api<unknown[]>("/api/drivers"),
        api<unknown[]>("/api/bookings"),
        api<unknown[]>("/api/forfaits"),
        api<unknown[]>("/api/majorations"),
        api<unknown>("/api/settings"),
      ]);

      setData({
        tenant:      adaptTenant(meRes.tenant),
        vehicles:    vehicles.map(adaptVehicle),
        drivers:     drivers.map(adaptDriver),
        bookings:    bookings.map(adaptBooking),
        forfaits:    forfaits.map(adaptForfait),
        majorations: majorations.map(adaptMajoration),
        settings:    adaptSettings(settings, (meRes.tenant as any)?.nom),
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      // Ignorer les erreurs d'auth (401) — Clerk n'était pas encore prêt
      if (msg.includes("401") || msg.includes("Unauthorized") || msg.includes("Non autorisé")) return;
      console.error("StoreContext: fetch error", e);
      toast.error("Erreur de chargement des données");
    } finally {
      setLoading(false);
    }
  }, []);

  // Attendre que Clerk ait validé la session avant de charger les données
  useEffect(() => {
    if (authLoaded && isSignedIn) refresh();
  }, [authLoaded, isSignedIn, refresh]);

  // ── Live polling — detect new bookings from the widget ────────────────────
  useEffect(() => {
    const INTERVAL = 30_000; // 30 s
    const knownIds = new Set<string>();
    let isFirstPoll = true;
    let timer: ReturnType<typeof setInterval> | null = null;

    async function poll() {
      if (document.visibilityState !== "visible") return;
      try {
        const fresh = await api<unknown[]>("/api/bookings");
        const adapted = fresh.map(adaptBooking);

        if (isFirstPoll) {
          // Seed known IDs without showing toasts
          adapted.forEach(b => b.id && knownIds.add(b.id));
          isFirstPoll = false;
          return;
        }

        const newOnes = adapted.filter(b => b.id && !knownIds.has(b.id));
        if (newOnes.length > 0) {
          newOnes.forEach(b => knownIds.add(b.id));
          setData(d => {
            const existingIds = new Set(d.bookings.map(x => x.id));
            const toAdd = newOnes.filter(b => !existingIds.has(b.id));
            if (toAdd.length === 0) return d;
            toAdd.forEach(b => {
              toast(`🔔 Nouvelle réservation — ${b.client_prenom} ${b.client_nom}`, {
                description: b.trajet,
                duration: 6000,
              });
            });
            return { ...d, bookings: [...toAdd, ...d.bookings] };
          });
        }
      } catch {
        // silent — don't disrupt the UI on poll failure
      }
    }

    function startPolling() {
      if (timer) return;
      timer = setInterval(poll, INTERVAL);
    }

    // Run first poll after 8s (initial refresh() should be done by then)
    const seedTimer = setTimeout(() => { poll(); startPolling(); }, 8000);

    function onVisibility() {
      if (document.visibilityState === "visible") startPolling();
      else if (timer) { clearInterval(timer); timer = null; }
    }
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearTimeout(seedTimer);
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // ── Vehicles ──────────────────────────────────────────────────────────────

  async function addVehicle(v: Omit<Vehicle, "id" | "courses">) {
    const created = await api<unknown>("/api/vehicles", { method: "POST", body: JSON.stringify({
      nom: v.nom, type: v.type, module: "VTC",
      passagers: v.passagers, bagages: v.bagages,
      tarif_base: v.tarif_base, tarif_km: v.tarif_km, tarif_minimum: v.tarif_minimum,
      actif: v.actif,
    }) });
    setData(d => ({ ...d, vehicles: [...d.vehicles, adaptVehicle(created)] }));
  }

  async function updateVehicle(id: string, updates: Partial<Vehicle>) {
    setData(d => ({ ...d, vehicles: d.vehicles.map(v => v.id === id ? { ...v, ...updates } : v) }));
    await api(`/api/vehicles/${id}`, { method: "PATCH", body: JSON.stringify({
      ...(updates.nom          !== undefined && { nom: updates.nom }),
      ...(updates.type         !== undefined && { type: updates.type }),
      ...(updates.passagers    !== undefined && { passagers: updates.passagers }),
      ...(updates.bagages      !== undefined && { bagages: updates.bagages }),
      ...(updates.tarif_base   !== undefined && { tarif_base: updates.tarif_base }),
      ...(updates.tarif_km     !== undefined && { tarif_km: updates.tarif_km }),
      ...(updates.tarif_minimum!== undefined && { tarif_minimum: updates.tarif_minimum }),
      ...(updates.actif        !== undefined && { actif: updates.actif }),
    }) });
  }

  async function deleteVehicle(id: string) {
    setData(d => ({ ...d, vehicles: d.vehicles.filter(v => v.id !== id) }));
    await api(`/api/vehicles/${id}`, { method: "DELETE" });
  }

  async function toggleVehicle(id: string) {
    const vehicle = data.vehicles.find(v => v.id === id);
    if (!vehicle) return;
    await updateVehicle(id, { actif: !vehicle.actif });
  }

  // ── Drivers ───────────────────────────────────────────────────────────────

  async function addDriver(d: Omit<Driver, "id" | "note" | "courses">) {
    const created = await api<unknown>("/api/drivers", { method: "POST", body: JSON.stringify({
      prenom: d.prenom, nom: d.nom, telephone: d.telephone,
      email: d.email, type: d.type,
    }) });
    setData(s => ({ ...s, drivers: [...s.drivers, adaptDriver(created)] }));
  }

  async function updateDriver(id: string, updates: Partial<Driver>) {
    setData(d => ({ ...d, drivers: d.drivers.map(dr => dr.id === id ? { ...dr, ...updates } : dr) }));
    await api(`/api/drivers/${id}`, { method: "PATCH", body: JSON.stringify({
      ...(updates.prenom    !== undefined && { prenom: updates.prenom }),
      ...(updates.nom       !== undefined && { nom: updates.nom }),
      ...(updates.telephone !== undefined && { telephone: updates.telephone }),
      ...(updates.email     !== undefined && { email: updates.email }),
      ...(updates.type      !== undefined && { type: updates.type }),
      ...(updates.statut    !== undefined && { statut: updates.statut }),
    }) });
  }

  async function deleteDriver(id: string) {
    setData(d => ({ ...d, drivers: d.drivers.filter(dr => dr.id !== id) }));
    await api(`/api/drivers/${id}`, { method: "DELETE" });
  }

  async function updateDriverStatus(id: string, statut: DriverStatus) {
    await updateDriver(id, { statut });
  }

  // ── Bookings ──────────────────────────────────────────────────────────────

  async function addBooking(b: Omit<Booking, "id">) {
    const created = await api<unknown>("/api/bookings", { method: "POST", body: JSON.stringify({
      vehicle_id:       b.vehicule_id,
      client_prenom:    b.client_prenom,
      client_nom:       b.client_nom,
      client_email:     "", // widget fournit l'email
      client_telephone: b.client_telephone,
      client_notes:     b.notes,
      depart_adresse:   b.depart,
      depart_lat:       0,
      depart_lng:       0,
      arrivee_adresse:  b.arrivee,
      arrivee_lat:      0,
      arrivee_lng:      0,
      distance_km:      b.distance_km,
      duree_minutes:    0,
      tarif_total:      b.montant,
      devise:           b.devise,
      passagers:        b.passagers,
      bagages:          b.bagages,
      siege_auto:       (b.rehausseur > 0 || b.siege_auto_qty > 0)
        ? { rehausseur: b.rehausseur, siege_auto: b.siege_auto_qty }
        : null,
      date_aller:       new Date().toISOString(),
    }) });
    setData(d => ({ ...d, bookings: [adaptBooking(created), ...d.bookings] }));
  }

  async function updateBooking(id: string, updates: Partial<Booking>) {
    setData(d => ({ ...d, bookings: d.bookings.map(b => b.id === id ? { ...b, ...updates } : b) }));
    const apiUpdates: Record<string, unknown> = {};
    if (updates.statut    !== undefined) apiUpdates.statut    = toApiStatus(updates.statut);
    if (updates.driver_id !== undefined) apiUpdates.driver_id = updates.driver_id;
    if (updates.notes     !== undefined) apiUpdates.client_notes = updates.notes;
    if (Object.keys(apiUpdates).length) {
      await api(`/api/bookings/${id}`, { method: "PATCH", body: JSON.stringify(apiUpdates) });
    }
  }

  async function deleteBooking(id: string) {
    setData(d => ({ ...d, bookings: d.bookings.filter(b => b.id !== id) }));
    await api(`/api/bookings/${id}`, { method: "DELETE" });
  }

  async function updateBookingStatus(id: string, statut: BookingStatus) {
    await updateBooking(id, { statut });
  }

  async function assignDriver(bookingId: string, driverId: string) {
    const driver = data.drivers.find(dr => dr.id === driverId);
    const chauffeur = driver ? `${driver.prenom} ${driver.nom[0]}.` : "Assigné";
    setData(d => ({
      ...d,
      bookings: d.bookings.map(b => b.id === bookingId ? { ...b, driver_id: driverId, chauffeur } : b),
    }));
    await api(`/api/bookings/${bookingId}`, { method: "PATCH", body: JSON.stringify({ driver_id: driverId }) });
  }

  // ── Forfaits ──────────────────────────────────────────────────────────────

  async function addForfait(f: Omit<Forfait, "id">) {
    const created = await api<unknown>("/api/forfaits", { method: "POST", body: JSON.stringify({
      nom:        f.nom,
      depart:     f.adresse_depart,
      arrivee:    f.adresse_arrivee,
      vehicule_id: f.vehicule_id !== "ALL" ? f.vehicule_id : null,
      prix:       f.prix_fixe,
      sens:       f.sens === "ALLER_RETOUR" ? "BOTH" : "ONE_WAY",
    }) });
    setData(d => ({ ...d, forfaits: [...d.forfaits, adaptForfait(created)] }));
  }

  async function updateForfait(id: string, updates: Partial<Forfait>) {
    setData(d => ({ ...d, forfaits: d.forfaits.map(f => f.id === id ? { ...f, ...updates } : f) }));
    await api(`/api/forfaits/${id}`, { method: "PATCH", body: JSON.stringify({
      ...(updates.nom             !== undefined && { nom: updates.nom }),
      ...(updates.adresse_depart  !== undefined && { depart: updates.adresse_depart }),
      ...(updates.adresse_arrivee !== undefined && { arrivee: updates.adresse_arrivee }),
      ...(updates.prix_fixe       !== undefined && { prix: updates.prix_fixe }),
      ...(updates.actif           !== undefined && { actif: updates.actif }),
      ...(updates.sens            !== undefined && { sens: updates.sens === "ALLER_RETOUR" ? "BOTH" : "ONE_WAY" }),
    }) });
  }

  async function deleteForfait(id: string) {
    setData(d => ({ ...d, forfaits: d.forfaits.filter(f => f.id !== id) }));
    await api(`/api/forfaits/${id}`, { method: "DELETE" });
  }

  async function toggleForfait(id: string) {
    const f = data.forfaits.find(x => x.id === id);
    if (f) await updateForfait(id, { actif: !f.actif });
  }

  async function duplicateForfait(id: string) {
    const src = data.forfaits.find(f => f.id === id);
    if (!src) return;
    await addForfait({ ...src, nom: src.nom + " (copie)", actif: false });
  }

  // ── Majorations ───────────────────────────────────────────────────────────

  async function addMajoration(m: Omit<Majoration, "id">) {
    const created = await api<unknown>("/api/majorations", { method: "POST", body: JSON.stringify({
      nom:         m.nom,
      type:        m.type,
      valeur:      m.valeur,
      heure_debut: m.heure_debut,
      heure_fin:   m.heure_fin,
      jours:       m.jours,
    }) });
    setData(d => ({ ...d, majorations: [...d.majorations, adaptMajoration(created)] }));
  }

  async function updateMajoration(id: string, updates: Partial<Majoration>) {
    setData(d => ({ ...d, majorations: d.majorations.map(m => m.id === id ? { ...m, ...updates } : m) }));
    await api(`/api/majorations/${id}`, { method: "PATCH", body: JSON.stringify({
      ...(updates.nom         !== undefined && { nom: updates.nom }),
      ...(updates.type        !== undefined && { type: updates.type }),
      ...(updates.valeur      !== undefined && { valeur: updates.valeur }),
      ...(updates.heure_debut !== undefined && { heure_debut: updates.heure_debut }),
      ...(updates.heure_fin   !== undefined && { heure_fin: updates.heure_fin }),
      ...(updates.jours       !== undefined && { jours: updates.jours }),
      ...(updates.actif       !== undefined && { actif: updates.actif }),
    }) });
  }

  async function deleteMajoration(id: string) {
    setData(d => ({ ...d, majorations: d.majorations.filter(m => m.id !== id) }));
    await api(`/api/majorations/${id}`, { method: "DELETE" });
  }

  async function toggleMajoration(id: string) {
    const m = data.majorations.find(x => x.id === id);
    if (m) await updateMajoration(id, { actif: !m.actif });
  }

  // ── Settings ──────────────────────────────────────────────────────────────

  async function saveSettings(s: Settings) {
    setData(d => ({ ...d, settings: s, tenant: { ...d.tenant, nom: s.nom_organisation || d.tenant.nom } }));
    await api("/api/settings", { method: "PUT", body: JSON.stringify({
      nom_organisation:   s.nom_organisation,
      logo_url:           s.logo_url,
      url_site:           s.url_site,
      titre:              s.titre,
      timezone:           s.timezone,
      devise:             s.devise,
      pays:               s.pays,
      couleur_principale: s.couleur_principale,
      couleur_bouton:     s.couleur_boutons,
      couleur_icones:     s.couleur_icones,
      paiement_chauffeur: s.paiement_chauffeur,
      paiement_en_ligne:  s.paiement_en_ligne,
      mode_vacances:      s.mode_vacances,
      msg_mode_vacances:  s.msg_mode_vacances,
      rehausseur_max:     s.rehausseur_max,
      rehausseur_prix:    s.rehausseur_prix,
      siege_auto_max:     s.siege_auto_max,
      siege_auto_prix:    s.siege_auto_prix,
      distance_min_km:    s.distance_min_km,
      distance_max_km:    s.distance_max_km,
      frais_approche:     s.frais_approche,
    }) });
  }

  return (
    <StoreContext.Provider value={{
      data, loading, refresh,
      addVehicle, updateVehicle, deleteVehicle, toggleVehicle,
      addDriver, updateDriver, deleteDriver, updateDriverStatus,
      addBooking, updateBooking, deleteBooking, updateBookingStatus, assignDriver,
      addForfait, updateForfait, deleteForfait, toggleForfait, duplicateForfait,
      addMajoration, updateMajoration, deleteMajoration, toggleMajoration,
      saveSettings,
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
