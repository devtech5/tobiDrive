"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Users,
  CheckCircle,
  Clock,
  CreditCard,
  Calendar,
  TrendingUp,
  AlertCircle,
  Building2,
  User,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/currency";

const REFERENCE_DEVISES = ["XOF", "XAF", "EUR", "USD", "GBP", "NGN", "GHS", "CAD"];

interface Stats {
  revenue: {
    reference_devise: string;
    total: number;
    total_by_devise: { devise: string; amount: number; converted: number }[];
    this_month: number;
    this_month_by_devise: { devise: string; amount: number; converted: number }[];
  };
  tenants: {
    total: number;
    particulier: number;
    entreprise: number;
    active: number;
    pending_kyc: number;
    suspended: number;
  };
  subscriptions: {
    trialing: number;
    active: number;
    past_due: number;
    cancelled: number;
  };
  activity: {
    bookings_total: number;
    bookings_this_month: number;
    rentals_total: number;
    rentals_this_month: number;
    deliveries_total: number;
    deliveries_this_month: number;
  };
  new_tenants_last_30_days: number;
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground font-medium mb-1">{label}</p>
            <p className="text-2xl font-bold text-foreground leading-tight">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ml-3 ${color}`}>
            <Icon size={18} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CssBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-28 flex-shrink-0 truncate">{label}</span>
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-semibold text-foreground w-8 text-right flex-shrink-0">{value}</span>
    </div>
  );
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refDevise, setRefDevise] = useState("XOF");

  const loadStats = useCallback((devise: string) => {
    setLoading(true);
    fetch(`/api/admin/stats?ref=${devise}`)
      .then((r) => {
        if (r.status === 403) throw new Error("Accès refusé — vous n'êtes pas super admin.");
        if (!r.ok) throw new Error("Erreur lors du chargement des statistiques.");
        return r.json();
      })
      .then(setStats)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStats(refDevise);
  }, [refDevise, loadStats]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-screen">
        <div className="animate-spin w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[60vh] gap-3">
        <AlertCircle size={40} className="text-red-500" />
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!stats) return null;

  const totalSubscriptions =
    stats.subscriptions.trialing +
    stats.subscriptions.active +
    stats.subscriptions.past_due +
    stats.subscriptions.cancelled;

  const KPI_CARDS = [
    {
      label: "Revenu total",
      value: formatCurrency(stats.revenue.total, stats.revenue.reference_devise),
      sub: `${formatCurrency(stats.revenue.this_month, stats.revenue.reference_devise)} ce mois-ci`,
      icon: Wallet,
      color: "bg-green-50 text-green-600",
    },
    {
      label: "Total Abonnés",
      value: stats.tenants.total,
      sub: `${stats.tenants.particulier} particuliers · ${stats.tenants.entreprise} entreprises`,
      icon: Users,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Comptes Actifs",
      value: stats.tenants.active,
      sub: `sur ${stats.tenants.total} abonnés`,
      icon: CheckCircle,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "En attente KYC",
      value: stats.tenants.pending_kyc,
      sub: `${stats.tenants.suspended} suspendu${stats.tenants.suspended > 1 ? "s" : ""}`,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Abonnements Actifs",
      value: stats.subscriptions.active + stats.subscriptions.trialing,
      sub: `${stats.subscriptions.trialing} en essai · ${stats.subscriptions.past_due} en retard`,
      icon: CreditCard,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "Courses ce mois",
      value:
        stats.activity.bookings_this_month +
        stats.activity.rentals_this_month +
        stats.activity.deliveries_this_month,
      sub: `${stats.activity.bookings_this_month} VTC · ${stats.activity.rentals_this_month} Loc. · ${stats.activity.deliveries_this_month} Livr.`,
      icon: Calendar,
      color: "bg-sky-50 text-sky-600",
    },
    {
      label: "Nouveaux (30j)",
      value: stats.new_tenants_last_30_days,
      sub: "nouveaux abonnés",
      icon: TrendingUp,
      color: "bg-rose-50 text-rose-600",
    },
  ];

  const planData = [
    { label: "STARTER",    value: 0, color: "bg-slate-400" },
    { label: "PRO",        value: 0, color: "bg-blue-500" },
    { label: "ENTERPRISE", value: 0, color: "bg-violet-600" },
  ];

  const statutData = [
    { label: "Actifs",       value: stats.tenants.active,      color: "bg-emerald-500" },
    { label: "En att. KYC", value: stats.tenants.pending_kyc,  color: "bg-amber-500" },
    { label: "Suspendus",    value: stats.tenants.suspended,    color: "bg-red-500" },
  ];
  const maxStatut = Math.max(...statutData.map((s) => s.value), 1);

  const subData = [
    { label: "En essai",   value: stats.subscriptions.trialing,  color: "bg-sky-400" },
    { label: "Actif",      value: stats.subscriptions.active,    color: "bg-emerald-500" },
    { label: "En retard",  value: stats.subscriptions.past_due,  color: "bg-amber-500" },
    { label: "Annulé",     value: stats.subscriptions.cancelled, color: "bg-red-400" },
  ];
  const maxSub = Math.max(...subData.map((s) => s.value), 1);

  const activityData = [
    { label: "VTC (total)",       value: stats.activity.bookings_total,   color: "bg-blue-500" },
    { label: "Location (total)",  value: stats.activity.rentals_total,    color: "bg-violet-500" },
    { label: "Livraison (total)", value: stats.activity.deliveries_total, color: "bg-emerald-500" },
  ];
  const maxActivity = Math.max(...activityData.map((a) => a.value), 1);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground">Super Admin</h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-red-600 text-white uppercase tracking-wider">
              Platform Admin
            </span>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">Vue globale de la plateforme Tobi Drive</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground font-medium">Devise de référence</label>
          <select
            className="px-3 py-2 text-sm rounded-xl border border-border bg-background outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            value={refDevise}
            onChange={(e) => setRefDevise(e.target.value)}
          >
            {REFERENCE_DEVISES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Revenu par devise (si plusieurs devises actives sur la plateforme) */}
      {stats.revenue.total_by_devise.length > 1 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">Revenu par devise (converti en {refDevise})</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats.revenue.total_by_devise.map((b) => (
                <div key={b.devise} className="rounded-xl border border-border p-3">
                  <p className="text-xs text-muted-foreground">{b.devise}</p>
                  <p className="text-sm font-semibold text-foreground">{formatCurrency(b.amount, b.devise)}</p>
                  <p className="text-xs text-muted-foreground">≈ {formatCurrency(b.converted, refDevise)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {KPI_CARDS.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Répartition par statut */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">Répartition par statut</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-3">
            {statutData.map((item) => (
              <CssBar key={item.label} {...item} max={maxStatut} />
            ))}
          </CardContent>
        </Card>

        {/* Répartition abonnements */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">Abonnements</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-3">
            {subData.map((item) => (
              <CssBar key={item.label} {...item} max={maxSub} />
            ))}
          </CardContent>
        </Card>

        {/* Activité globale */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold">Activité globale (total)</CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-3">
            {activityData.map((item) => (
              <CssBar key={item.label} {...item} max={maxActivity} />
            ))}
          </CardContent>
        </Card>

      </div>

      {/* Quick info cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <User size={14} className="text-blue-600" />
              Particuliers vs Entreprises
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="flex items-end gap-4">
              <div className="flex-1 text-center">
                <p className="text-3xl font-bold text-blue-600">{stats.tenants.particulier}</p>
                <p className="text-xs text-muted-foreground mt-1">Particuliers</p>
              </div>
              <div className="w-px h-12 bg-border" />
              <div className="flex-1 text-center">
                <p className="text-3xl font-bold text-violet-600">{stats.tenants.entreprise}</p>
                <p className="text-xs text-muted-foreground mt-1">Entreprises</p>
              </div>
            </div>
            {stats.tenants.total > 0 && (
              <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-blue-500 rounded-l-full transition-all"
                  style={{ width: `${(stats.tenants.particulier / stats.tenants.total) * 100}%` }}
                />
                <div
                  className="h-full bg-violet-500 rounded-r-full transition-all"
                  style={{ width: `${(stats.tenants.entreprise / stats.tenants.total) * 100}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2 pt-5 px-5">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Building2 size={14} className="text-emerald-600" />
              Activité ce mois
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-blue-600">{stats.activity.bookings_this_month}</p>
                <p className="text-[11px] text-muted-foreground mt-1">VTC</p>
              </div>
              <div className="bg-violet-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-violet-600">{stats.activity.rentals_this_month}</p>
                <p className="text-[11px] text-muted-foreground mt-1">Location</p>
              </div>
              <div className="bg-emerald-50 rounded-lg p-3">
                <p className="text-2xl font-bold text-emerald-600">{stats.activity.deliveries_this_month}</p>
                <p className="text-[11px] text-muted-foreground mt-1">Livraison</p>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
