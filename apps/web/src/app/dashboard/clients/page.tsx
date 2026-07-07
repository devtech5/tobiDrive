"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Users, Search, Phone, Mail, MapPin, TrendingUp,
  Star, Calendar, ChevronRight, Loader2,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Booking = {
  id: string;
  client_prenom: string;
  client_nom: string;
  client_email: string;
  client_telephone: string;
  client_entreprise?: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  tarif_total: number;
  devise: string;
  statut: string;
  paiement_statut: string;
};

type Client = {
  email: string;
  prenom: string;
  nom: string;
  telephone: string;
  entreprise?: string;
  bookings: Booking[];
  total_depense: number;
  nb_reservations: number;
  nb_annulations: number;
  derniere_reservation: string;
  devise: string;
};

function parseDate(str: string): Date | null {
  if (!str) return null;
  const d = new Date(str);
  if (!isNaN(d.getTime())) return d;
  const [dp, tp] = str.split(" ");
  const parts = dp?.split("/");
  if (parts?.length === 3) {
    const [day, month, year] = parts;
    const [h, m] = (tp || "00:00").split(":");
    return new Date(Number(year), Number(month) - 1, Number(day), Number(h || 0), Number(m || 0));
  }
  return null;
}

function buildClients(bookings: Booking[]): Client[] {
  const map = new Map<string, Client>();
  for (const b of bookings) {
    const key = b.client_email?.toLowerCase() || `${b.client_prenom}_${b.client_nom}`;
    if (!map.has(key)) {
      map.set(key, {
        email: b.client_email,
        prenom: b.client_prenom,
        nom: b.client_nom,
        telephone: b.client_telephone,
        entreprise: b.client_entreprise,
        bookings: [],
        total_depense: 0,
        nb_reservations: 0,
        nb_annulations: 0,
        derniere_reservation: b.date_aller,
        devise: b.devise || "XOF",
      });
    }
    const c = map.get(key)!;
    c.bookings.push(b);
    c.nb_reservations++;
    if (b.statut === "CANCELLED") c.nb_annulations++;
    else c.total_depense += b.tarif_total || 0;
    // keep latest date
    const bDate = parseDate(b.date_aller);
    const cDate = parseDate(c.derniere_reservation);
    if (bDate && cDate && bDate > cDate) c.derniere_reservation = b.date_aller;
  }
  return Array.from(map.values()).sort((a, b) => b.total_depense - a.total_depense);
}

function clientTier(c: Client, t: (key: TKey) => string): { label: string; color: string } {
  if (c.nb_reservations >= 10 || c.total_depense >= 500000)
    return { label: t("cli_tier_vip"), color: "bg-amber-100 text-amber-800 border-amber-200" };
  if (c.nb_reservations >= 5 || c.total_depense >= 150000)
    return { label: t("cli_tier_regular"), color: "bg-blue-100 text-blue-800 border-blue-200" };
  if (c.nb_reservations >= 2)
    return { label: t("cli_tier_loyal"), color: "bg-violet-100 text-violet-800 border-violet-200" };
  return { label: t("cli_tier_new"), color: "bg-gray-100 text-gray-600 border-gray-200" };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ClientsPage() {
  const { t } = useLang();
  const [bookings, setBookings]   = useState<Booking[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [selected, setSelected]   = useState<Client | null>(null);
  const [sort, setSort]           = useState<"depense" | "nb" | "recent">("depense");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetch("/api/bookings").then(r => r.json());
      setBookings(Array.isArray(data) ? data : []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const clients = useMemo(() => buildClients(bookings), [bookings]);

  const filtered = useMemo(() => {
    let list = clients;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(c =>
        c.prenom.toLowerCase().includes(q) ||
        c.nom.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.telephone?.includes(q) ||
        c.entreprise?.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      if (sort === "depense") return b.total_depense - a.total_depense;
      if (sort === "nb")      return b.nb_reservations - a.nb_reservations;
      const da = parseDate(a.derniere_reservation)?.getTime() ?? 0;
      const db = parseDate(b.derniere_reservation)?.getTime() ?? 0;
      return db - da;
    });
  }, [clients, search, sort]);

  // Stats
  const totalClients    = clients.length;
  const vipClients      = clients.filter(c => clientTier(c, t).label === t("cli_tier_vip")).length;
  const newThisMonth    = clients.filter(c => {
    const d = parseDate(c.derniere_reservation);
    if (!d) return false;
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const totalRevenu = clients.reduce((s, c) => s + c.total_depense, 0);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <DashboardHeader title={t("title_clients")} />

      <main className="flex-1 px-4 sm:px-6 py-6 max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Users size={22} className="text-blue-600" /> {t("title_clients")}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">{t("cli_subtitle")}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: t("cli_total"), value: totalClients, icon: Users, color: "text-blue-600 bg-blue-50" },
            { label: t("cli_vip"), value: vipClients, icon: Star, color: "text-amber-600 bg-amber-50" },
            { label: t("cli_active_month"), value: newThisMonth, icon: Calendar, color: "text-violet-600 bg-violet-50" },
            { label: t("cli_total_revenue"), value: totalRevenu > 0 ? totalRevenu.toLocaleString() + " " + (clients[0]?.devise || "XOF") : "0", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50" },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${s.color}`}>
                <s.icon size={18} />
              </div>
              <div>
                <p className="text-xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder={t("cli_search_full")}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <div className="flex rounded-lg border border-gray-200 overflow-hidden text-sm flex-shrink-0">
            {([["depense", t("cli_sort_spend")], ["nb", t("cli_sort_count")], ["recent", t("cli_sort_recent")]] as const).map(([k, v]) => (
              <button key={k} onClick={() => setSort(k)}
                className={`px-3 py-1.5 font-medium transition-colors ${sort === k ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
                {v}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-blue-600" /></div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <Users size={48} className="text-gray-200 mb-4" />
            <p className="text-gray-500 font-medium">{t("cli_no_results")}</p>
            <p className="text-sm text-gray-400 mt-1">{t("cli_no_results_sub")}</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-50 overflow-hidden">
            {filtered.map(c => {
              const tier = clientTier(c, t);
              const taux = c.nb_reservations > 0 ? Math.round(((c.nb_reservations - c.nb_annulations) / c.nb_reservations) * 100) : 100;
              return (
                <button key={c.email || c.prenom + c.nom} onClick={() => setSelected(c)}
                  className="w-full flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors text-left">
                  {/* Avatar */}
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white font-bold text-base flex-shrink-0">
                    {c.prenom[0]}{c.nom[0]}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900">{c.prenom} {c.nom}</span>
                      <Badge className={`text-[10px] font-semibold px-1.5 py-0.5 border ${tier.color}`}>{tier.label}</Badge>
                      {c.entreprise && <span className="text-xs text-gray-400 truncate hidden sm:block">{c.entreprise}</span>}
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      {c.email    && <span className="text-xs text-gray-400 flex items-center gap-1"><Mail size={11} />{c.email}</span>}
                      {c.telephone && <span className="text-xs text-gray-400 flex items-center gap-1"><Phone size={11} />{c.telephone}</span>}
                    </div>
                  </div>
                  {/* Stats */}
                  <div className="hidden md:flex items-center gap-6 flex-shrink-0 text-right">
                    <div>
                      <p className="text-sm font-bold text-gray-900">{c.nb_reservations}</p>
                      <p className="text-xs text-gray-400">{t("cli_col_reservations")}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{taux}%</p>
                      <p className="text-xs text-gray-400">{t("cli_col_success_rate")}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{c.total_depense.toLocaleString()} {c.devise}</p>
                      <p className="text-xs text-gray-400">{t("cli_col_total_spent")}</p>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </main>

      {/* Client detail */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/30" onClick={() => setSelected(null)}>
          <div className="bg-white h-full sm:h-screen w-full sm:w-[420px] shadow-2xl overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white font-bold text-xl">
                  {selected.prenom[0]}{selected.nom[0]}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selected.prenom} {selected.nom}</h2>
                  {selected.entreprise && <p className="text-sm text-gray-500">{selected.entreprise}</p>}
                  <Badge className={`mt-1 text-xs border ${clientTier(selected, t).color}`}>{clientTier(selected, t).label}</Badge>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
            </div>

            <div className="p-6 space-y-5">
              {/* Contact */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t("cli_contact")}</p>
                {selected.email     && <div className="flex items-center gap-2 text-sm text-gray-700"><Mail size={14} className="text-gray-400" />{selected.email}</div>}
                {selected.telephone && <div className="flex items-center gap-2 text-sm text-gray-700"><Phone size={14} className="text-gray-400" />{selected.telephone}</div>}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: t("cli_stat_reservations"), value: selected.nb_reservations },
                  { label: t("cli_stat_cancellations"),  value: selected.nb_annulations },
                  { label: t("cli_stat_success_rate"),  value: selected.nb_reservations > 0 ? Math.round(((selected.nb_reservations - selected.nb_annulations) / selected.nb_reservations) * 100) + "%" : "100%" },
                ].map(s => (
                  <div key={s.label} className="bg-gray-50 rounded-xl p-3 text-center">
                    <p className="text-lg font-bold text-gray-900">{s.value}</p>
                    <p className="text-xs text-gray-400">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                <p className="text-xs text-blue-600 font-semibold uppercase tracking-wide mb-1">{t("cli_total_spent")}</p>
                <p className="text-2xl font-bold text-blue-700">{selected.total_depense.toLocaleString()} {selected.devise}</p>
              </div>

              {/* Booking history */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">{t("cli_history")} ({selected.bookings.length})</p>
                <div className="space-y-2">
                  {selected.bookings.slice().sort((a, b) => {
                    const da = parseDate(a.date_aller)?.getTime() ?? 0;
                    const db = parseDate(b.date_aller)?.getTime() ?? 0;
                    return db - da;
                  }).map(b => (
                    <div key={b.id} className="bg-gray-50 rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${{
                          PENDING: "bg-amber-100 text-amber-700 border-amber-200",
                          CONFIRMED: "bg-blue-100 text-blue-700 border-blue-200",
                          IN_PROGRESS: "bg-violet-100 text-violet-700 border-violet-200",
                          COMPLETED: "bg-emerald-100 text-emerald-700 border-emerald-200",
                          CANCELLED: "bg-red-100 text-red-700 border-red-200",
                        }[b.statut] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}>
                          {{PENDING:t("status_pending"),CONFIRMED:t("status_confirmed"),IN_PROGRESS:t("status_in_progress"),COMPLETED:t("status_completed"),CANCELLED:t("status_cancelled")}[b.statut] ?? b.statut}
                        </span>
                        <span className="text-xs font-bold text-gray-900">{b.tarif_total?.toLocaleString()} {b.devise}</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <MapPin size={10} className="text-gray-400" />
                        <span className="truncate">{b.depart_adresse} → {b.arrivee_adresse}</span>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        {parseDate(b.date_aller)?.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
