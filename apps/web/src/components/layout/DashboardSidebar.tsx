"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useClerk, UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard, Calendar, Car, Users, Share2,
  Settings, LogOut, ChevronRight, MapPin, TrendingUp,
  BarChart2, ShieldCheck, Package, Key, Lock, Zap, Tag,
  CalendarDays, UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useUser } from "@clerk/nextjs";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useLang } from "@/contexts/LanguageContext";
import { useStore } from "@/contexts/StoreContext";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  locked?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  accent?: string;   // dot color class
  items: NavItem[];
};

function SectionLabel({ label, accent }: { label: string; accent?: string }) {
  return (
    <div className="flex items-center gap-2 px-3 pt-4 pb-1">
      {accent && <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", accent)} />}
      <span className="text-[10px] font-semibold uppercase tracking-widest text-white/30 select-none">
        {label}
      </span>
    </div>
  );
}

function NavLink({
  href, label, icon: Icon, active, locked, onClick,
}: NavItem & { active: boolean; onClick?: () => void }) {
  if (locked) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/25 cursor-not-allowed select-none">
        <Icon size={15} className="flex-shrink-0" />
        <span className="flex-1">{label}</span>
        <Lock size={11} className="opacity-40" />
      </div>
    );
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group",
        active
          ? "bg-blue-600 text-white shadow-md shadow-blue-900/40"
          : "text-white/60 hover:bg-white/8 hover:text-white"
      )}
    >
      <Icon size={15} className="flex-shrink-0" />
      <span className="flex-1">{label}</span>
      {active && <ChevronRight size={13} className="opacity-50" />}
    </Link>
  );
}

function NavContent({ onLinkClick }: { onLinkClick?: () => void }) {
  const path     = usePathname();
  const router   = useRouter();
  const { signOut } = useClerk();
  const { t }    = useLang();
  const { data } = useStore();
  const { user } = useUser();

  const tenant   = data.tenant;
  const firstName = user?.firstName ?? "";
  const displayName = tenant.type === "COMPANY"
    ? tenant.nom
    : [firstName, tenant.nom].filter(Boolean).join(" ") || "Opérateur";
  const initials = displayName
    .split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "OP";

  const modes: string[] = tenant.mode ?? [];
  const hasLocation = modes.includes("LOCATION");
  const hasDelivery = modes.includes("DELIVERY");

  const GROUPS: NavGroup[] = [
    {
      id: "general",
      label: t("nav_dashboard"),
      items: [
        { href: "/dashboard", label: t("nav_dashboard"), icon: LayoutDashboard },
      ],
    },
    {
      id: "vtc",
      label: "VTC",
      accent: "bg-blue-500",
      items: [
        { href: "/dashboard/reservations", label: t("nav_reservations"), icon: Calendar },
        { href: "/dashboard/planning",     label: "Planning",             icon: CalendarDays },
        { href: "/dashboard/clients",      label: "CRM Clients",          icon: UserCheck },
        { href: "/dashboard/vehicules",    label: t("nav_vehicules"),    icon: Car },
        { href: "/dashboard/chauffeurs",   label: t("nav_chauffeurs"),   icon: Users },
        { href: "/dashboard/forfaits",     label: t("nav_forfaits"),     icon: MapPin },
        { href: "/dashboard/majorations",  label: t("nav_majorations"),  icon: TrendingUp },
        { href: "/dashboard/options",      label: "Options extras",       icon: Zap },
        { href: "/dashboard/promos",       label: "Codes promo",          icon: Tag },
      ],
    },
    {
      id: "location",
      label: "Location",
      accent: "bg-violet-500",
      items: [
        { href: "/dashboard/location/vehicules",    label: "Véhicules",       icon: Car,      locked: !hasLocation },
        { href: "/dashboard/location/calendrier",   label: "Calendrier",      icon: Calendar, locked: !hasLocation },
        { href: "/dashboard/location/reservations", label: "Réservations",    icon: Key,      locked: !hasLocation },
      ],
    },
    {
      id: "delivery",
      label: "Livraison",
      accent: "bg-emerald-500",
      items: [
        { href: "/dashboard/livraison/commandes",  label: "Commandes",   icon: Package, locked: !hasDelivery },
        { href: "/dashboard/livraison/livreurs",   label: "Livreurs",    icon: Users,   locked: !hasDelivery },
        { href: "/dashboard/livraison/suivi",      label: "Suivi GPS",   icon: MapPin,  locked: !hasDelivery },
      ],
    },
    {
      id: "config",
      label: "Configuration",
      items: [
        { href: "/dashboard/rapport",    label: t("nav_rapport"),    icon: BarChart2 },
        { href: "/dashboard/widget",     label: "Liens de réservation", icon: Share2 },
        { href: "/dashboard/parametres", label: t("nav_parametres"), icon: Settings },
        { href: "/dashboard/kyc",        label: t("nav_kyc"),        icon: ShieldCheck },
      ],
    },
  ];

  function isActive(href: string) {
    return path === href || (href !== "/dashboard" && path.startsWith(href));
  }

  function handleSignOut() {
    signOut(() => router.push("/"));
  }

  return (
    <div className="flex flex-col h-full bg-[#0F172A] text-white">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-white/8 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-sm flex-shrink-0">T</div>
        <span className="font-bold text-lg tracking-tight">Tobi Drive</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto scrollbar-none">
        {GROUPS.map((group, gi) => (
          <div key={group.id}>
            {/* Section header — hide "general" label, it's just the dashboard */}
            {group.id !== "general" && (
              <SectionLabel label={group.label} accent={group.accent} />
            )}
            {gi === 0 && <div className="mt-2" />}

            {/* Locked module hint */}
            {(group.id === "location" && !hasLocation) || (group.id === "delivery" && !hasDelivery) ? (
              <div className="mx-1 mb-1">
                {group.items.map(item => (
                  <NavLink key={item.href} {...item} active={false} locked onClick={onLinkClick} />
                ))}
                <p className="text-[10px] text-white/20 px-3 pb-1">
                  Module non activé — configurez vos activités
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {group.items.map(item => (
                  <NavLink
                    key={item.href}
                    {...item}
                    active={isActive(item.href)}
                    onClick={onLinkClick}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-white/8 space-y-1 flex-shrink-0">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0">{initials}</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-white truncate">{displayName}</p>
            <p className="text-xs text-white/40 truncate">{tenant.plan}</p>
          </div>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/10 transition-all w-full"
        >
          <LogOut size={15} />
          <span>{t("nav_signout")}</span>
        </button>
      </div>
      {/* Required by Clerk to enable openUserProfile() modal */}
      <div className="hidden">
        <UserButton />
      </div>
    </div>
  );
}

export function DashboardSidebar() {
  const { isOpen, close } = useMobileNav();

  return (
    <>
      <aside className="hidden lg:flex flex-col w-64 min-h-screen flex-shrink-0">
        <NavContent />
      </aside>

      <Sheet open={isOpen} onOpenChange={open => { if (!open) close(); }}>
        <SheetContent side="left" className="w-72 p-0 border-0 bg-[#0F172A]">
          <NavContent onLinkClick={close} />
        </SheetContent>
      </Sheet>
    </>
  );
}
