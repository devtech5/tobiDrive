"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useClerk, UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard, Calendar, Car, Users, Share2,
  Settings, LogOut, ChevronRight, MapPin, TrendingUp,
  BarChart2, Package, Key, Zap, Tag,
  CalendarDays, UserCheck, Repeat,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useMobileNav } from "@/contexts/MobileNavContext";
import { useLang } from "@/contexts/LanguageContext";
import { useStore } from "@/contexts/StoreContext";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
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
      <span className="text-[10px] font-semibold uppercase tracking-widest text-white/50 select-none">
        {label}
      </span>
    </div>
  );
}

function NavLink({
  href, label, icon: Icon, active, onClick,
}: NavItem & { active: boolean; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
        active
          ? "bg-brand text-white shadow-md shadow-black/20"
          : "text-white/60 hover:bg-white/8 hover:text-white"
      )}
    >
      <Icon size={15} className={cn("flex-shrink-0 transition-transform duration-200", !active && "group-hover:translate-x-0.5")} />
      <span className="flex-1">{label}</span>
      {active && <ChevronRight size={13} className="opacity-60" />}
    </Link>
  );
}

function NavContent({ onLinkClick }: { onLinkClick?: () => void }) {
  const path     = usePathname();
  const router   = useRouter();
  const { signOut } = useClerk();
  const { t }    = useLang();
  const { data } = useStore();

  const tenant   = data.tenant;
  const displayName = tenant.nom || "Opérateur";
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
        { href: "/dashboard/recurrentes",  label: t("nav_recurring"),     icon: Repeat },
        { href: "/dashboard/planning",     label: t("nav_planning"),      icon: CalendarDays },
        { href: "/dashboard/clients",      label: t("nav_clients"),       icon: UserCheck },
        { href: "/dashboard/vehicules",    label: t("nav_vehicules"),    icon: Car },
        { href: "/dashboard/chauffeurs",   label: t("nav_chauffeurs"),   icon: Users },
        { href: "/dashboard/forfaits",     label: t("nav_forfaits"),     icon: MapPin },
        { href: "/dashboard/majorations",  label: t("nav_majorations"),  icon: TrendingUp },
        { href: "/dashboard/options",      label: t("nav_options"),       icon: Zap },
        { href: "/dashboard/promos",       label: t("nav_promos"),        icon: Tag },
      ],
    },
    {
      id: "location",
      label: t("nav_location_group"),
      accent: "bg-violet-500",
      items: [
        { href: "/dashboard/location/vehicules",    label: t("nav_loc_vehicles"),     icon: Car },
        { href: "/dashboard/location/calendrier",   label: t("nav_loc_calendar"),     icon: Calendar },
        { href: "/dashboard/location/reservations", label: t("nav_loc_reservations"), icon: Key },
      ],
    },
    {
      id: "delivery",
      label: t("nav_delivery_group"),
      accent: "bg-emerald-500",
      items: [
        { href: "/dashboard/livraison/commandes",  label: t("nav_liv_orders"),   icon: Package },
        { href: "/dashboard/livraison/livreurs",   label: t("liv_drv_title"),    icon: Users },
        { href: "/dashboard/livraison/suivi",      label: t("liv_suivi_title"),  icon: MapPin },
      ],
    },
    {
      id: "config",
      label: t("nav_config_group"),
      items: [
        { href: "/dashboard/rapport",    label: t("nav_rapport"),    icon: BarChart2 },
        { href: "/dashboard/widget",     label: t("nav_widget"),     icon: Share2 },
        { href: "/dashboard/parametres", label: t("nav_parametres"), icon: Settings },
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
        <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center font-bold text-sm flex-shrink-0">T</div>
        <span className="font-bold text-lg tracking-tight">Tobi Drive</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 overflow-y-auto scrollbar-none">
        {GROUPS.map((group, gi) => {
          // Modules non activés à l'inscription : entièrement masqués, pas grisés.
          // Ils réapparaissent automatiquement dès que le tenant active le module
          // (mode) correspondant — voir tenant.mode chargé depuis le StoreContext.
          if (group.id === "location" && !hasLocation) return null;
          if (group.id === "delivery" && !hasDelivery) return null;

          return (
            <div key={group.id}>
              {/* Section header — hide "general" label, it's just the dashboard */}
              {group.id !== "general" && (
                <SectionLabel label={group.label} accent={group.accent} />
              )}
              {gi === 0 && <div className="mt-2" />}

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
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-white/8 space-y-1 flex-shrink-0">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-brand flex items-center justify-center text-xs font-bold flex-shrink-0">{initials}</div>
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
