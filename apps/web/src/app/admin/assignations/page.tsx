"use client";

import { useEffect, useState, useCallback } from "react";
import { ClipboardList, Search, User, Car, ChevronLeft, ChevronRight } from "lucide-react";
import { useLang, type Lang, type TKey } from "@/contexts/LanguageContext";

type Driver = {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  statut: string;
};

type Vehicle = { id: string; nom: string; type: string };
type Tenant = { id: string; nom: string; email: string };

type Booking = {
  id: string;
  client_prenom: string;
  client_nom: string;
  client_telephone: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  statut: string;
  tarif_total: number;
  devise: string;
  driver: Driver | null;
  vehicle: Vehicle;
  tenant: Tenant;
};

function getStatusLabels(t: (key: TKey) => string): Record<string, string> {
  return {
    PENDING: t("status_pending"),
    CONFIRMED: t("status_confirmed"),
    IN_PROGRESS: t("status_in_progress"),
    COMPLETED: t("status_completed"),
    CANCELLED: t("status_cancelled"),
  };
}

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-400 border border-amber-500/20",
  CONFIRMED: "bg-blue-500/15 text-blue-400 border border-blue-500/20",
  IN_PROGRESS: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20",
  COMPLETED: "bg-slate-500/15 text-slate-400 border border-slate-500/20",
  CANCELLED: "bg-red-500/15 text-red-400 border border-red-500/20",
};

const DRIVER_STATUS_COLORS: Record<string, string> = {
  DISPONIBLE: "text-emerald-400",
  EN_COURSE: "text-blue-400",
  INDISPONIBLE: "text-amber-400",
  SUSPENDU: "text-red-400",
};

export default function AdminAssignationsPage() {
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const STATUS_LABELS = getStatusLabels(t);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [statut, setStatut] = useState("");
  const [search, setSearch] = useState("");

  const limit = 50;
  const totalPages = Math.ceil(total / limit);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (statut) params.set("statut", statut);
    const res = await fetch(`/api/admin/assignations?${params}`);
    const data = await res.json();
    setBookings(data.bookings ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }, [page, statut]);

  useEffect(() => { load(); }, [load]);

  const filtered = search.trim()
    ? bookings.filter((b) => {
        const q = search.toLowerCase();
        return (
          b.client_prenom.toLowerCase().includes(q) ||
          b.client_nom.toLowerCase().includes(q) ||
          b.tenant.nom.toLowerCase().includes(q) ||
          (b.driver && `${b.driver.prenom} ${b.driver.nom}`.toLowerCase().includes(q)) ||
          b.depart_adresse.toLowerCase().includes(q) ||
          b.arrivee_adresse.toLowerCase().includes(q)
        );
      })
    : bookings;

  return (
    <div className="min-h-screen bg-[#0f172a] text-white p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-red-600/20 flex items-center justify-center">
          <ClipboardList size={20} className="text-red-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">{t("ada_title")}</h1>
          <p className="text-sm text-white/50">{total} {t("ada_total_courses_suffix")}</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            placeholder={t("ada_search_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm rounded-lg bg-white/6 border border-white/10 text-white placeholder:text-white/30 focus:outline-none focus:border-red-500/50 w-72"
          />
        </div>
        <select
          value={statut}
          onChange={(e) => { setStatut(e.target.value); setPage(1); }}
          className="px-3 py-2 text-sm rounded-lg bg-white/6 border border-white/10 text-white focus:outline-none focus:border-red-500/50"
        >
          <option value="">{t("res_all_statuses")}</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>

      {/* Tableau */}
      <div className="rounded-xl border border-white/8 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/8 bg-white/3">
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("ada_th_date")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("res_th_client")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("ada_th_operator")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("liv_cmd_th_route")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("lbl_vehicle")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("res_assigned_driver")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("ada_th_fare")}</th>
                <th className="text-left px-4 py-3 text-white/50 font-medium">{t("liv_cmd_th_status")}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-white/30">{t("rec_loading")}</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-white/30">
                    {t("ada_no_results")}
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                    <td className="px-4 py-3 text-white/60 whitespace-nowrap">
                      {new Date(b.date_aller).toLocaleDateString(locale, {
                        day: "2-digit", month: "2-digit", year: "2-digit",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{b.client_prenom} {b.client_nom}</div>
                      <div className="text-xs text-white/40">{b.client_telephone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{b.tenant.nom}</div>
                      <div className="text-xs text-white/40">{b.tenant.email}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[200px]">
                      <div className="text-white/80 truncate text-xs">{b.depart_adresse}</div>
                      <div className="text-white/40 truncate text-xs">→ {b.arrivee_adresse}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 text-white/70">
                        <Car size={12} className="text-white/30 flex-shrink-0" />
                        <span className="text-xs">{b.vehicle.nom}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {b.driver ? (
                        <div>
                          <div className="flex items-center gap-1.5">
                            <User size={12} className="text-white/30 flex-shrink-0" />
                            <span className="text-white font-medium text-xs">
                              {b.driver.prenom} {b.driver.nom}
                            </span>
                          </div>
                          <div className={`text-[10px] mt-0.5 ${DRIVER_STATUS_COLORS[b.driver.statut] ?? "text-white/40"}`}>
                            {b.driver.statut.replace("_", " ")}
                          </div>
                        </div>
                      ) : (
                        <span className="text-white/25 text-xs italic">{t("liv_cmd_unassigned_badge")}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-white/70 text-xs whitespace-nowrap">
                      {b.tarif_total.toLocaleString(locale)} {b.devise}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_COLORS[b.statut] ?? "bg-white/10 text-white/50"}`}>
                        {STATUS_LABELS[b.statut] ?? b.statut}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-white/50">
          <span>{t("ada_page_label", { page, total: totalPages })}</span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3 py-1.5 rounded-lg bg-white/6 border border-white/10 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <ChevronLeft size={14} /> {t("ada_prev")}
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-3 py-1.5 rounded-lg bg-white/6 border border-white/10 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
            >
              {t("ada_next")} <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
