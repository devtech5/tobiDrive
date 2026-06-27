"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Building2,
  Layers,
  Globe2,
  ClipboardList,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
};

function NavLink({
  href,
  label,
  icon: Icon,
  active,
  badge,
}: NavItem & { active: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
        active
          ? "bg-red-600 text-white shadow-md shadow-red-900/40"
          : "text-white/60 hover:bg-white/8 hover:text-white"
      )}
    >
      <Icon size={15} className="flex-shrink-0" />
      <span className="flex-1">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex-shrink-0">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
      {active && !badge && <ChevronRight size={13} className="opacity-50" />}
    </Link>
  );
}

interface AdminSidebarProps {
  pendingModes?: number;
}

export function AdminSidebar({ pendingModes = 0 }: AdminSidebarProps) {
  const path = usePathname();
  const router = useRouter();
  const { signOut } = useClerk();

  const NAV: NavItem[] = [
    { href: "/admin",         label: "Dashboard",            icon: LayoutDashboard },
    { href: "/admin/tenants", label: "Abonnés",              icon: Building2 },
    { href: "/admin/carte",   label: "Carte mondiale",       icon: Globe2 },
    { href: "/admin/assignations", label: "Assignations",        icon: ClipboardList },
    { href: "/admin/modes",        label: "Changements de mode", icon: Layers, badge: pendingModes },
  ];

  function isActive(href: string) {
    if (href === "/admin") return path === "/admin";
    return path.startsWith(href);
  }

  function handleSignOut() {
    signOut(() => router.push("/"));
  }

  return (
    <aside className="hidden lg:flex flex-col w-64 min-h-screen flex-shrink-0 bg-[#0F172A]">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-white/8 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center font-bold text-sm flex-shrink-0 text-white">
          A
        </div>
        <div className="flex flex-col min-w-0">
          <span className="font-bold text-white text-sm leading-tight">Tobi Drive</span>
          <span className="text-[10px] text-red-400 font-semibold uppercase tracking-wider leading-tight">
            Super Admin
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV.map((item) => (
          <NavLink key={item.href} {...item} active={isActive(item.href)} />
        ))}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-white/8">
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-white/50 hover:text-white hover:bg-white/10 transition-all w-full"
        >
          <LogOut size={15} />
          <span>Se déconnecter</span>
        </button>
      </div>
    </aside>
  );
}
