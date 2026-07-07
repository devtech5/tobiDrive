"use client";

import { useState, useEffect, useCallback } from "react";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { useLang, type Lang, type TKey } from "@/contexts/LanguageContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ChevronLeft, ChevronRight, CalendarDays, Car, User,
  MapPin, Clock, Loader2,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type Booking = {
  id: string;
  client_prenom: string;
  client_nom: string;
  client_telephone: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  date_retour?: string;
  type_trajet: string;
  statut: string;
  tarif_total: number;
  devise: string;
  vehicle?: { nom: string; type: string };
  driver?: { prenom: string; nom: string };
};

type Vehicle = { id: string; nom: string; type: string };

const STATUS_COLORS: Record<string, string> = {
  PENDING:     "bg-amber-100 text-amber-800 border-amber-200",
  CONFIRMED:   "bg-blue-100 text-blue-800 border-blue-200",
  IN_PROGRESS: "bg-violet-100 text-violet-800 border-violet-200",
  COMPLETED:   "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED:   "bg-red-100 text-red-800 border-red-200",
};

const STATUS_KEYS: Record<string, TKey> = {
  PENDING:     "status_pending",
  CONFIRMED:   "status_confirmed",
  IN_PROGRESS: "status_in_progress",
  COMPLETED:   "status_completed",
  CANCELLED:   "status_cancelled",
};

const DOW_BY_LANG: Record<Lang, string[]> = {
  fr: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  es: ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"],
};

const MONTHS_BY_LANG: Record<Lang, string[]> = {
  fr: ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"],
  en: ["January","February","March","April","May","June","July","August","September","October","November","December"],
  es: ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"],
};

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

function getMonday(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1 - day);
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function sameDay(a: Date, b: Date) {
  return a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}

function parseDate(str: string): Date | null {
  if (!str) return null;
  // Try ISO
  const d = new Date(str);
  if (!isNaN(d.getTime())) return d;
  // Try DD/MM/YYYY HH:mm
  const [dp, tp] = str.split(" ");
  const parts = dp?.split("/");
  if (parts?.length === 3) {
    const [day, month, year] = parts;
    const [h, m] = (tp || "00:00").split(":");
    return new Date(Number(year), Number(month) - 1, Number(day), Number(h), Number(m));
  }
  return null;
}

function formatTime(str: string, locale: string): string {
  const d = parseDate(str);
  if (!d) return "";
  return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PlanningPage() {
  const { t, lang } = useLang();
  const DOW = DOW_BY_LANG[lang];
  const MONTHS = MONTHS_BY_LANG[lang];
  const locale = LOCALE_BY_LANG[lang];
  const [bookings, setBookings]   = useState<Booking[]>([]);
  const [vehicles, setVehicles]   = useState<Vehicle[]>([]);
  const [loading, setLoading]     = useState(true);
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [view, setView]           = useState<"week" | "month">("week");
  const [filterVehicle, setFilterVehicle] = useState("all");
  const [selected, setSelected]   = useState<Booking | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, v] = await Promise.all([
        fetch("/api/bookings").then(r => r.json()),
        fetch("/api/vehicles").then(r => r.json()),
      ]);
      setBookings(Array.isArray(b) ? b : []);
      setVehicles(Array.isArray(v) ? v : []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Week days
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Month view: first day of month
  const monthStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), 1);
  const daysInMonth = new Date(weekStart.getFullYear(), weekStart.getMonth() + 1, 0).getDate();
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), i + 1));

  function bookingsForDay(day: Date) {
    return bookings.filter(b => {
      if (filterVehicle !== "all" && b.vehicle?.nom !== filterVehicle) return false;
      const d = parseDate(b.date_aller);
      if (!d) return false;
      return sameDay(d, day);
    });
  }

  function goWeekPrev()  { setWeekStart(d => addDays(d, -7)); }
  function goWeekNext()  { setWeekStart(d => addDays(d,  7)); }
  function goMonthPrev() { setWeekStart(d => new Date(d.getFullYear(), d.getMonth() - 1, 1)); }
  function goMonthNext() { setWeekStart(d => new Date(d.getFullYear(), d.getMonth() + 1, 1)); }

  const prevFn = view === "week" ? goWeekPrev : goMonthPrev;
  const nextFn = view === "week" ? goWeekNext : goMonthNext;

  const viewDays   = view === "week" ? days : monthDays;
  const todayLabel = view === "week"
    ? t("plan_week_of", { day: weekStart.getDate(), month: MONTHS[weekStart.getMonth()], year: weekStart.getFullYear() })
    : `${MONTHS[weekStart.getMonth()]} ${weekStart.getFullYear()}`;

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <DashboardHeader title={t("title_planning")} />

      <main className="flex-1 px-4 sm:px-6 py-6 max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <CalendarDays size={22} className="text-blue-600" /> {t("title_planning")}
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">{t("plan_subtitle")}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Vehicle filter */}
            <Select value={filterVehicle} onValueChange={(v) => setFilterVehicle(v ?? "all")}>
              <SelectTrigger className="w-40 h-9 text-sm">
                <SelectValue placeholder={t("plan_all_vehicles")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("plan_all_vehicles")}</SelectItem>
                {vehicles.map(v => (
                  <SelectItem key={v.id} value={v.nom}>{v.nom}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* View toggle */}
            <div className="flex rounded-lg border border-gray-200 overflow-hidden text-sm">
              <button onClick={() => setView("week")} className={`px-3 py-1.5 font-medium transition-colors ${view === "week" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
                {t("plan_week")}
              </button>
              <button onClick={() => setView("month")} className={`px-3 py-1.5 font-medium transition-colors ${view === "month" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
                {t("plan_month")}
              </button>
            </div>

            {/* Navigation */}
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={prevFn}><ChevronLeft size={16} /></Button>
              <span className="text-sm font-medium text-gray-700 px-2 min-w-[220px] text-center">{todayLabel}</span>
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={nextFn}><ChevronRight size={16} /></Button>
            </div>

            <Button variant="outline" size="sm" onClick={() => setWeekStart(getMonday(new Date()))}>{t("plan_today")}</Button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-blue-600" /></div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            {/* Day headers */}
            <div className={`grid border-b border-gray-100 ${view === "week" ? "grid-cols-7" : "grid-cols-7"}`}>
              {DOW.map(d => (
                <div key={d} className="text-center py-3 text-xs font-semibold text-gray-500 border-r border-gray-100 last:border-r-0">{d}</div>
              ))}
            </div>

            {/* Cells */}
            {view === "week" ? (
              <div className="grid grid-cols-7 min-h-[500px]">
                {days.map(day => {
                  const dayBookings = bookingsForDay(day);
                  const isToday     = sameDay(day, new Date());
                  return (
                    <div key={day.toISOString()} className="border-r border-gray-100 last:border-r-0 p-2 min-h-[140px]">
                      <div className={`text-sm font-semibold mb-2 w-7 h-7 flex items-center justify-center rounded-full ${isToday ? "bg-blue-600 text-white" : "text-gray-700"}`}>
                        {day.getDate()}
                      </div>
                      <div className="space-y-1">
                        {dayBookings.slice(0, 4).map(b => (
                          <button key={b.id} onClick={() => setSelected(b)}
                            className={`w-full text-left text-[10px] px-1.5 py-1 rounded-lg border font-medium truncate cursor-pointer hover:opacity-80 transition-opacity ${STATUS_COLORS[b.statut] || "bg-gray-100 text-gray-700 border-gray-200"}`}>
                            {formatTime(b.date_aller, locale)} {b.client_prenom} {b.client_nom[0]}.
                          </button>
                        ))}
                        {dayBookings.length > 4 && (
                          <p className="text-[10px] text-gray-400 pl-1">+{dayBookings.length - 4} {t("plan_others")}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Month view — rows of 7 */
              (() => {
                const firstDow = (monthStart.getDay() + 6) % 7; // 0=Mon
                const cells: (Date | null)[] = [
                  ...Array.from({ length: firstDow }, () => null),
                  ...monthDays,
                ];
                // pad to multiple of 7
                while (cells.length % 7 !== 0) cells.push(null);
                const rows: (Date | null)[][] = [];
                for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
                return (
                  <div>
                    {rows.map((row, ri) => (
                      <div key={ri} className="grid grid-cols-7 border-b border-gray-100 last:border-b-0">
                        {row.map((day, ci) => {
                          if (!day) return <div key={ci} className="border-r border-gray-100 last:border-r-0 bg-gray-50 min-h-[80px]" />;
                          const dayBookings = bookingsForDay(day);
                          const isToday = sameDay(day, new Date());
                          return (
                            <div key={ci} className="border-r border-gray-100 last:border-r-0 p-1.5 min-h-[80px]">
                              <div className={`text-xs font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full ${isToday ? "bg-blue-600 text-white" : "text-gray-600"}`}>
                                {day.getDate()}
                              </div>
                              {dayBookings.slice(0, 2).map(b => (
                                <button key={b.id} onClick={() => setSelected(b)}
                                  className={`w-full text-left text-[9px] px-1 py-0.5 rounded mb-0.5 truncate font-medium ${STATUS_COLORS[b.statut] || "bg-gray-100 text-gray-700"}`}>
                                  {b.client_prenom} {b.client_nom[0]}.
                                </button>
                              ))}
                              {dayBookings.length > 2 && <p className="text-[9px] text-gray-400">+{dayBookings.length - 2}</p>}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* Legend */}
        <div className="flex flex-wrap gap-3 mt-4">
          {Object.entries(STATUS_KEYS).map(([k, key]) => (
            <div key={k} className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border font-medium ${STATUS_COLORS[k]}`}>
              {t(key)}
            </div>
          ))}
        </div>
      </main>

      {/* Detail panel */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <Badge className={`text-xs font-medium border ${STATUS_COLORS[selected.statut]}`}>{t(STATUS_KEYS[selected.statut] ?? "status_pending")}</Badge>
                <h3 className="text-lg font-bold text-gray-900 mt-2">{selected.client_prenom} {selected.client_nom}</h3>
                <p className="text-sm text-gray-500">{selected.client_telephone}</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex gap-2 items-start">
                <MapPin size={14} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-gray-800">{selected.depart_adresse}</p>
                  <p className="text-gray-500">→ {selected.arrivee_adresse}</p>
                </div>
              </div>
              <div className="flex gap-2 items-center">
                <Clock size={14} className="text-gray-400 flex-shrink-0" />
                <p className="text-gray-700">{selected.date_aller && formatTime(selected.date_aller, locale)} — {parseDate(selected.date_aller)?.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}</p>
              </div>
              {selected.vehicle && (
                <div className="flex gap-2 items-center">
                  <Car size={14} className="text-gray-400 flex-shrink-0" />
                  <p className="text-gray-700">{selected.vehicle.nom}</p>
                </div>
              )}
              {selected.driver && (
                <div className="flex gap-2 items-center">
                  <User size={14} className="text-gray-400 flex-shrink-0" />
                  <p className="text-gray-700">{selected.driver.prenom} {selected.driver.nom}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
              <span className="text-sm text-gray-500">{t("plan_fare")}</span>
              <span className="text-lg font-bold text-gray-900">{selected.tarif_total?.toLocaleString()} {selected.devise}</span>
            </div>

            <Button className="w-full" variant="outline" onClick={() => setSelected(null)}>{t("plan_close")}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
