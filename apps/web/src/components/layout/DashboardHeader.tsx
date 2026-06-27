"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, Search, Menu, Check, CheckCheck, Calendar, X,
  Settings, Code2, BarChart2, LogOut, ChevronRight, User, CreditCard, Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@clerk/nextjs";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useStore } from "@/contexts/StoreContext";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { BOOKING_STATUS_CONFIG, BookingStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

const PAGE_MAP: Record<string, { titleKey: TKey; subKey: TKey }> = {
  "/dashboard":              { titleKey: "title_dashboard",    subKey: "sub_dashboard" },
  "/dashboard/reservations": { titleKey: "title_reservations", subKey: "sub_reservations" },
  "/dashboard/vehicules":    { titleKey: "title_vehicules",    subKey: "sub_vehicules" },
  "/dashboard/chauffeurs":   { titleKey: "title_chauffeurs",   subKey: "sub_chauffeurs" },
  "/dashboard/forfaits":     { titleKey: "title_forfaits",     subKey: "sub_forfaits" },
  "/dashboard/majorations":  { titleKey: "title_majorations",  subKey: "sub_majorations" },
  "/dashboard/rapport":      { titleKey: "title_rapport",      subKey: "sub_rapport" },
  "/dashboard/widget":       { titleKey: "title_widget",       subKey: "sub_widget" },
  "/dashboard/parametres":   { titleKey: "title_parametres",   subKey: "sub_parametres" },
  "/dashboard/kyc":          { titleKey: "title_kyc",          subKey: "sub_kyc" },
  "/dashboard/abonnement":   { titleKey: "title_abonnement",   subKey: "sub_abonnement" },
};

// ─── Notification helpers ──────────────────────────────────────────────────────

const NOTIF_STORAGE_KEY = "tobidrive_notif_read_at";

interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  icon: BookingStatus;
  href: string;
}

const STATUS_NOTIF: Record<BookingStatus, { title: string; color: string; bg: string }> = {
  pending:     { title: "Nouvelle réservation",    color: "text-amber-600",  bg: "bg-amber-50" },
  confirmed:   { title: "Réservation confirmée",   color: "text-blue-600",   bg: "bg-blue-50" },
  in_progress: { title: "Course en cours",         color: "text-violet-600", bg: "bg-violet-50" },
  completed:   { title: "Course terminée",         color: "text-emerald-600",bg: "bg-emerald-50" },
  cancelled:   { title: "Réservation annulée",     color: "text-red-500",    bg: "bg-red-50" },
};

function timeAgo(dateStr: string): string {
  if (!dateStr) return "";
  const [datePart, timePart] = dateStr.split(" ");
  const [dd, mm, yyyy] = datePart.split("/");
  const [hh, min] = (timePart || "00:00").split(":");
  const d = new Date(+yyyy, +mm - 1, +dd, +hh, +min);
  const diff = Date.now() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1)  return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)   return `il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7)     return `il y a ${days}j`;
  return `${dd}/${mm}/${yyyy}`;
}

function dateTimestamp(dateStr: string): number {
  if (!dateStr) return 0;
  const [datePart, timePart] = dateStr.split(" ");
  const [dd, mm, yyyy] = datePart.split("/");
  const [hh, min] = (timePart || "00:00").split(":");
  return new Date(+yyyy, +mm - 1, +dd, +hh, +min).getTime();
}

// ─── Click-outside hook ────────────────────────────────────────────────────────

function useClickOutside(ref: React.RefObject<HTMLElement | null>, handler: () => void) {
  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) handler();
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [ref, handler]);
}

// ─── Header ───────────────────────────────────────────────────────────────────

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
}

export function DashboardHeader({ title, subtitle }: DashboardHeaderProps) {
  const { toggle } = useMobileNav();
  const { data } = useStore();
  const { user } = useUser();
  const pathname = usePathname();
  const { lang, setLang, t } = useLang();

  const pageConfig = PAGE_MAP[pathname];
  const displayTitle    = pageConfig ? t(pageConfig.titleKey) : title;
  const displaySubtitle = pageConfig ? t(pageConfig.subKey)   : subtitle;

  const [notifOpen, setNotifOpen]   = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [readAt, setReadAt]          = useState<number>(0);
  const [search, setSearch]          = useState("");
  const [searchOpen, setSearchOpen]  = useState(false);

  const notifRef   = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef  = useRef<HTMLDivElement>(null);

  useClickOutside(notifRef,   () => setNotifOpen(false));
  useClickOutside(profileRef, () => setProfileOpen(false));
  useClickOutside(searchRef,  () => setSearchOpen(false));

  // Load last-read timestamp
  useEffect(() => {
    const stored = localStorage.getItem(NOTIF_STORAGE_KEY);
    if (stored) setReadAt(Number(stored));
  }, []);

  // Build notifications from bookings (sorted newest first by created_at)
  const notifications: Notification[] = [...data.bookings]
    .sort((a, b) => dateTimestamp(b.created_at || b.date) - dateTimestamp(a.created_at || a.date))
    .slice(0, 8)
    .map(b => ({
      id: b.id,
      title: STATUS_NOTIF[b.statut].title,
      body: `${b.client_prenom} ${b.client_nom} — ${b.trajet}`,
      time: timeAgo(b.created_at || b.date),
      icon: b.statut,
      href: "/dashboard/reservations",
    }));

  const unreadCount = notifications.filter(
    n => dateTimestamp(
      data.bookings.find(b => b.id === n.id)?.created_at ||
      data.bookings.find(b => b.id === n.id)?.date || ""
    ) > readAt
  ).length;

  function markAllRead() {
    const now = Date.now();
    setReadAt(now);
    localStorage.setItem(NOTIF_STORAGE_KEY, String(now));
  }

  function isUnread(n: Notification) {
    const b = data.bookings.find(bk => bk.id === n.id);
    return dateTimestamp(b?.created_at || b?.date || "") > readAt;
  }

  // Quick search filter
  const searchResults = search.trim()
    ? data.bookings.filter(b =>
        `${b.client_prenom} ${b.client_nom} ${b.trajet} ${b.id}`.toLowerCase().includes(search.toLowerCase())
      ).slice(0, 5)
    : [];

  // Nom affiché : prénom Clerk + nom DB (particulier) ou nom société (entreprise)
  const tenant = data.tenant;
  const firstName = user?.firstName ?? "";
  const displayName = tenant.type === "COMPANY"
    ? tenant.nom
    : [firstName, tenant.nom].filter(Boolean).join(" ") || "Opérateur";
  const planLabel = tenant.plan;
  const operatorInitials = displayName
    .split(/\s+/)
    .map(w => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "OP";

  return (
    <header className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-border bg-background flex-shrink-0 relative z-40">
      {/* Left — title */}
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost" size="icon"
          className="lg:hidden flex-shrink-0 -ml-1"
          onClick={toggle}
          aria-label="Ouvrir le menu"
        >
          <Menu size={20} />
        </Button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-foreground truncate">{displayTitle}</h1>
          {displaySubtitle && (
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate hidden sm:block">{displaySubtitle}</p>
          )}
        </div>
      </div>

      {/* Right — actions */}
      <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">

        {/* ── Language toggle ── */}
        <button
          onClick={() => setLang(lang === "fr" ? "en" : "fr")}
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-border hover:bg-muted/60 transition-colors text-foreground"
          title={lang === "fr" ? "Switch to English" : "Passer en français"}
        >
          <Globe size={12} className="text-muted-foreground" />
          {lang === "fr" ? "EN" : "FR"}
        </button>

        {/* ── Search ── */}
        <div ref={searchRef} className="relative">
          <Button
            variant="ghost" size="icon"
            className="hidden sm:flex w-9 h-9"
            onClick={() => setSearchOpen(v => !v)}
          >
            <Search size={17} />
          </Button>

          {searchOpen && (
            <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-[60px] sm:top-11 w-auto sm:w-80 bg-white border border-border rounded-2xl shadow-xl overflow-hidden z-50">
              <div className="p-3 border-b border-border">
                <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-xl">
                  <Search size={13} className="text-muted-foreground flex-shrink-0" />
                  <input
                    autoFocus
                    placeholder="Chercher une réservation, client..."
                    className="flex-1 text-sm bg-transparent outline-none placeholder:text-muted-foreground"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                  {search && (
                    <button onClick={() => setSearch("")}>
                      <X size={13} className="text-muted-foreground hover:text-foreground" />
                    </button>
                  )}
                </div>
              </div>
              {search.trim() === "" ? (
                <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                  Tapez pour rechercher…
                </div>
              ) : searchResults.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                  Aucun résultat pour «&nbsp;{search}&nbsp;»
                </div>
              ) : (
                <div className="py-1">
                  {searchResults.map(b => {
                    const cfg = BOOKING_STATUS_CONFIG[b.statut];
                    return (
                      <Link
                        key={b.id}
                        href="/dashboard/reservations"
                        onClick={() => { setSearchOpen(false); setSearch(""); }}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors"
                      >
                        <Calendar size={14} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{b.client_prenom} {b.client_nom}</p>
                          <p className="text-xs text-muted-foreground truncate">{b.trajet}</p>
                        </div>
                        <span className={cn("text-xs px-1.5 py-0.5 rounded-full font-medium shrink-0", cfg.class.replace("border-", "").split(" ").filter(c => !c.startsWith("border")).join(" "))}>{cfg.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Notifications ── */}
        <div ref={notifRef} className="relative">
          <Button
            variant="ghost" size="icon"
            className="relative w-8 h-8 sm:w-9 sm:h-9"
            onClick={() => { setNotifOpen(v => !v); setProfileOpen(false); }}
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>

          {notifOpen && (
            <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-[60px] sm:top-11 w-auto sm:w-96 bg-white border border-border rounded-2xl shadow-xl overflow-hidden z-50">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">Notifications</h3>
                  {unreadCount > 0 && (
                    <Badge className="bg-blue-600 text-white text-[10px] h-4 px-1.5 rounded-full border-0">
                      {unreadCount}
                    </Badge>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <CheckCheck size={12} /> Tout lire
                  </button>
                )}
              </div>

              {/* List */}
              <div className="max-h-80 overflow-y-auto divide-y divide-border/50">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                    Aucune notification
                  </div>
                ) : notifications.map(n => {
                  const cfg = STATUS_NOTIF[n.icon];
                  const unread = isUnread(n);
                  return (
                    <Link
                      key={n.id}
                      href={n.href}
                      onClick={() => setNotifOpen(false)}
                      className={cn(
                        "flex items-start gap-3 px-4 py-3 hover:bg-muted/30 transition-colors",
                        unread && "bg-blue-50/40"
                      )}
                    >
                      <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5", cfg.bg)}>
                        <Calendar size={13} className={cfg.color} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn("text-xs font-semibold", unread ? "text-foreground" : "text-muted-foreground")}>{n.title}</p>
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap flex-shrink-0">{n.time}</span>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{n.body}</p>
                      </div>
                      {unread && <div className="w-1.5 h-1.5 rounded-full bg-blue-600 flex-shrink-0 mt-1.5" />}
                    </Link>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="border-t border-border">
                <Link
                  href="/dashboard/reservations"
                  onClick={() => setNotifOpen(false)}
                  className="flex items-center justify-center gap-1.5 py-3 text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50/50 transition-colors"
                >
                  Voir toutes les réservations <ChevronRight size={12} />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ── Profile ── */}
        <div ref={profileRef} className="relative ml-1">
          <button
            onClick={() => { setProfileOpen(v => !v); setNotifOpen(false); }}
            className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-muted/60 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {operatorInitials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold leading-tight truncate max-w-[120px]">{displayName}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">{planLabel}</p>
            </div>
            <ChevronRight size={12} className={cn("hidden sm:block text-muted-foreground transition-transform", profileOpen && "rotate-90")} />
          </button>

          {profileOpen && (
            <div className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-[60px] sm:top-12 w-auto sm:w-64 bg-white border border-border rounded-2xl shadow-xl overflow-hidden z-50">
              {/* User card */}
              <div className="px-4 py-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {operatorInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{displayName}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] font-medium px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded-full border border-blue-100">{planLabel}</span>
                      {tenant.type === "COMPANY" && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 bg-violet-50 text-violet-700 rounded-full border border-violet-100">Entreprise</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Menu */}
              <div className="py-1.5">
                {[
                  { icon: User,       label: "Mon profil",       href: "/dashboard/profil" },
                  { icon: Settings,   label: "Paramètres",       href: "/dashboard/parametres" },
                  { icon: Code2,      label: "Lien de réservation", href: "/dashboard/widget" },
                  { icon: BarChart2,  label: "Rapport",          href: "/dashboard/rapport" },
                ].map(({ icon: Icon, label, href }) => (
                  <Link
                    key={label}
                    href={href}
                    onClick={() => setProfileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted/40 transition-colors",
                      pathname === href ? "text-blue-600 font-medium" : "text-foreground"
                    )}
                  >
                    <Icon size={15} className={pathname === href ? "text-blue-600" : "text-muted-foreground"} />
                    {label}
                    {pathname === href && <Check size={13} className="ml-auto text-blue-600" />}
                  </Link>
                ))}
                {/* Mon abonnement — désactivé (accès libre en phase MVP) */}
                <div className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-not-allowed select-none opacity-40">
                  <CreditCard size={15} className="text-muted-foreground" />
                  <span>Mon abonnement</span>
                  <span className="ml-auto text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">Bientôt</span>
                </div>
              </div>

              {/* Logout */}
              <div className="border-t border-border py-1.5">
                <button
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors w-full"
                  onClick={() => setProfileOpen(false)}
                >
                  <LogOut size={15} />
                  Se déconnecter
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
