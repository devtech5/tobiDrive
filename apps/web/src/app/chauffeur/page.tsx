"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, MapPin, User, Clock, Phone, CheckCircle2, Play, Loader2, ArrowRight, Calendar, Package, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Suspense } from "react";
import { useLang, type TKey, type Lang } from "@/contexts/LanguageContext";

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

// ─── Types ────────────────────────────────────────────────────────────────────

interface BookingSummary {
  id: string;
  client_prenom: string;
  client_nom: string;
  client_telephone: string;
  depart_adresse: string;
  arrivee_adresse: string;
  date_aller: string;
  passagers: number;
  bagages: number;
  client_notes: string | null;
  tarif_total: number;
  devise: string;
  statut: string;
  vehicle: { id: string; nom: string };
}

interface Driver {
  id: string;
  prenom: string;
  nom: string;
  telephone: string;
  photo: string | null;
  statut: string;
  bookings: BookingSummary[];
}

// ─── Status config ─────────────────────────────────────────────────────────────

function getStatus(t: (key: TKey) => string): Record<string, { label: string; color: string; bg: string; next?: string; nextLabel?: string }> {
  return {
    PENDING:     { label: t("chf_status_pending"),   color: "text-amber-700",  bg: "bg-amber-50",  next: "CONFIRMED",   nextLabel: t("chf_next_confirm") },
    CONFIRMED:   { label: t("chf_status_confirmed"),  color: "text-blue-700",   bg: "bg-blue-50",   next: "IN_PROGRESS", nextLabel: t("chf_next_start") },
    IN_PROGRESS: { label: t("chf_status_inprogress"), color: "text-violet-700", bg: "bg-violet-50", next: "COMPLETED",   nextLabel: t("chf_next_finish") },
    COMPLETED:   { label: t("chf_status_completed"),  color: "text-green-700",  bg: "bg-green-50" },
    CANCELLED:   { label: t("chf_status_cancelled"),   color: "text-red-700",    bg: "bg-red-50" },
  };
}

// ─── Login ────────────────────────────────────────────────────────────────────

function DriverLogin({ onLogin }: { onLogin: (d: Driver) => void }) {
  const { t } = useLang();
  const [telephone, setTelephone] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function login() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/chauffeur/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telephone, code }),
      });
      if (!res.ok) { setError(t("chf_error_not_found")); return; }
      onLogin(await res.json());
    } catch {
      setError(t("chf_error_connection"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mx-auto">
            <Car size={22} className="text-white" />
          </div>
          <h1 className="text-xl font-bold text-white">{t("chf_login_title")}</h1>
          <p className="text-sm text-slate-400">Tobi Drive</p>
        </div>
        <div className="space-y-1.5">
          <label className="text-sm text-slate-300">{t("chf_phone_label")}</label>
          <input
            type="tel"
            placeholder="+225 07 00 00 00 00"
            value={telephone}
            onChange={e => setTelephone(e.target.value)}
            onKeyDown={e => e.key === "Enter" && login()}
            className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="driver-code" className="text-sm text-slate-300">{t("chf_code_label")}</label>
          <input
            id="driver-code"
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="XXXX-XXXX"
            value={code}
            onChange={e => setCode(e.target.value)}
            onKeyDown={e => e.key === "Enter" && login()}
            className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm uppercase placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-slate-400">{t("chf_code_hint")}</p>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          onClick={login}
          disabled={loading || telephone.length < 8 || code.trim().length < 8}
          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <><Loader2 size={14} className="animate-spin" /> {t("chf_connecting")}</> : t("mk_nav_signin")}
        </button>
      </div>
    </div>
  );
}

// ─── Booking card ─────────────────────────────────────────────────────────────

function BookingCard({ booking, onStatusChange }: { booking: BookingSummary; onStatusChange: (id: string, statut: string) => Promise<void> }) {
  const { t, lang } = useLang();
  const STATUS = getStatus(t);
  const [loading, setLoading] = useState(false);
  const cfg = STATUS[booking.statut] ?? STATUS.PENDING;

  async function next() {
    if (!cfg.next) return;
    setLoading(true);
    await onStatusChange(booking.id, cfg.next);
    setLoading(false);
  }

  const locale = LOCALE_BY_LANG[lang];
  const hour = new Date(booking.date_aller).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const dateStr = new Date(booking.date_aller).toLocaleDateString(locale, { day: "numeric", month: "short" });

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-gray-900">{booking.client_prenom} {booking.client_nom}</p>
          <a href={`tel:${booking.client_telephone}`} className="flex items-center gap-1 text-sm text-blue-600 hover:underline mt-0.5">
            <Phone size={11} /> {booking.client_telephone}
          </a>
        </div>
        <div className="text-right flex-shrink-0">
          <span className={cn("text-xs font-semibold px-2 py-1 rounded-full", cfg.color, cfg.bg)}>{cfg.label}</span>
          <p className="text-xs text-gray-500 mt-1">{dateStr} — {hour}</p>
        </div>
      </div>

      {/* Trajet */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-green-500" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-500">{t("mkv_mock_departure_label")}</p>
            <p className="text-sm font-medium text-gray-800 leading-tight">{booking.depart_adresse}</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-5 h-5 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
            <MapPin size={10} className="text-red-500" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-gray-500">{t("mkv_mock_arrival_label")}</p>
            <p className="text-sm font-medium text-gray-800 leading-tight">{booking.arrivee_adresse}</p>
          </div>
        </div>

        <div className="flex gap-3 pt-1 text-xs text-gray-500">
          <span className="flex items-center gap-1"><User size={11} /> {booking.passagers} {t("chf_pass_abbr")}</span>
          <span className="flex items-center gap-1"><Package size={11} /> {booking.bagages} {t("chf_bag_abbr")}</span>
          <span className="flex items-center gap-1 ml-auto text-blue-700 font-semibold">{booking.tarif_total.toLocaleString()} {booking.devise}</span>
        </div>

        {booking.client_notes && (
          <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2 italic">&ldquo;{booking.client_notes}&rdquo;</p>
        )}

        <p className="text-xs text-gray-400">{booking.vehicle.nom}</p>
      </div>

      {/* Action */}
      {cfg.next && (
        <div className="px-4 pb-4">
          <button
            onClick={next}
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> :
              booking.statut === "CONFIRMED" ? <Play size={14} /> :
              booking.statut === "IN_PROGRESS" ? <CheckCircle2 size={14} /> :
              <ArrowRight size={14} />}
            {cfg.nextLabel}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main view ────────────────────────────────────────────────────────────────

function DriverView({ driver: initialDriver, onLogout }: { driver: Driver; onLogout: () => void }) {
  const { t } = useLang();
  const [driver, setDriver] = useState(initialDriver);
  const [view, setView] = useState<"today" | "all">("today");
  const [allBookings, setAllBookings] = useState<BookingSummary[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);

  async function loadAll() {
    setLoadingAll(true);
    try {
      const res = await fetch("/api/chauffeur/bookings");
      if (res.ok) setAllBookings(await res.json());
    } finally {
      setLoadingAll(false);
    }
  }

  useEffect(() => {
    if (view === "all") loadAll();
  }, [view]);

  async function updateStatus(bookingId: string, statut: string) {
    await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statut }),
    });
    // Update local state
    setDriver(d => ({
      ...d,
      bookings: d.bookings.map(b => b.id === bookingId ? { ...b, statut } : b),
    }));
    if (view === "all") {
      setAllBookings(bs => bs.map(b => b.id === bookingId ? { ...b, statut } : b));
    }
  }

  const todayBookings = driver.bookings.filter(b => b.statut !== "CANCELLED");
  const displayedBookings = view === "today" ? todayBookings : allBookings;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="bg-slate-900 text-white px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">
              {driver.prenom.charAt(0)}{driver.nom.charAt(0)}
            </div>
            <div>
              <p className="font-semibold text-sm">{driver.prenom} {driver.nom}</p>
              <p className="text-xs text-slate-400">{driver.telephone}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-400" />
            <span className="text-xs text-slate-300">{t("chf_connected")}</span>
            <button onClick={onLogout} aria-label={t("chf_logout")} title={t("chf_logout")} className="ml-2 p-2 text-slate-300 hover:text-white">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Nav */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-lg mx-auto flex">
          {[
            { key: "today", label: t("chf_today"), icon: Clock },
            { key: "all",   label: t("chf_history"),  icon: Calendar },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setView(key as "today" | "all")}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors",
                view === key ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"
              )}
            >
              <Icon size={14} /> {label}
              {key === "today" && todayBookings.length > 0 && (
                <span className="bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                  {todayBookings.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 py-5 space-y-3">
        {view === "today" && todayBookings.length === 0 && (
          <div className="text-center py-12 space-y-2">
            <Car size={32} className="text-gray-300 mx-auto" />
            <p className="text-gray-500 font-medium">{t("chf_no_bookings_today")}</p>
            <p className="text-sm text-gray-400">{t("chf_no_bookings_hint")}</p>
          </div>
        )}
        {loadingAll && (
          <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-blue-600" /></div>
        )}
        {displayedBookings.map(b => (
          <BookingCard key={b.id} booking={b} onStatusChange={updateStatus} />
        ))}
      </div>
    </div>
  );
}

// ─── Page wrapper ─────────────────────────────────────────────────────────────

function ChauffeurPageInner() {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    localStorage.removeItem("driver_session"); // ancienne session sans code, devenue inutile
    fetch("/api/chauffeur/session")
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setDriver(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 size={28} className="animate-spin text-blue-500" />
      </div>
    );
  }

  async function logout() {
    await fetch("/api/chauffeur/session", { method: "DELETE" }).catch(() => {});
    setDriver(null);
  }

  if (!driver) return <DriverLogin onLogin={setDriver} />;
  return <DriverView driver={driver} onLogout={logout} />;
}

export default function ChauffeurPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><Loader2 size={28} className="animate-spin text-blue-500" /></div>}>
      <ChauffeurPageInner />
    </Suspense>
  );
}
