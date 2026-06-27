"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Search,
  Building2,
  User,
  ChevronRight,
  X,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Tenant {
  id: string;
  nom: string;
  email: string;
  telephone: string | null;
  type: "PARTICULAR" | "COMPANY";
  plan: "STARTER" | "PRO" | "ENTERPRISE";
  statut: "PENDING_KYC" | "ACTIVE" | "SUSPENDED";
  mode: string[];
  slug: string;
  created_at: string;
  subscription: {
    statut: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELLED";
    plan: string;
    trial_ends_at: string | null;
    current_period_end: string | null;
  } | null;
  _count: { bookings: number; rentals: number; packages: number };
}

const STATUT_CONFIG: Record<string, { label: string; className: string }> = {
  ACTIVE:      { label: "Actif",       className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  PENDING_KYC: { label: "KYC pendg.",  className: "bg-amber-100 text-amber-700 border-amber-200" },
  SUSPENDED:   { label: "Suspendu",    className: "bg-red-100 text-red-700 border-red-200" },
};

const PLAN_CONFIG: Record<string, { label: string; className: string }> = {
  STARTER:    { label: "Starter",    className: "bg-slate-100 text-slate-700 border-slate-200" },
  PRO:        { label: "Pro",        className: "bg-blue-100 text-blue-700 border-blue-200" },
  ENTERPRISE: { label: "Enterprise", className: "bg-violet-100 text-violet-700 border-violet-200" },
};

const SUB_CONFIG: Record<string, { label: string; className: string }> = {
  TRIALING:  { label: "Essai",     className: "bg-sky-100 text-sky-700 border-sky-200" },
  ACTIVE:    { label: "Actif",     className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  PAST_DUE:  { label: "En retard", className: "bg-amber-100 text-amber-700 border-amber-200" },
  CANCELLED: { label: "Annulé",    className: "bg-red-100 text-red-700 border-red-200" },
};

const MODE_LABELS: Record<string, string> = {
  VTC:      "VTC",
  LOCATION: "Location",
  DELIVERY: "Livraison",
};

function fmtDate(d: string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function StatusBadge({ statut }: { statut: string }) {
  const cfg = STATUT_CONFIG[statut] ?? { label: statut, className: "" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

function PlanBadge({ plan }: { plan: string }) {
  const cfg = PLAN_CONFIG[plan] ?? { label: plan, className: "" };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

function TenantDetailPanel({
  tenant,
  onClose,
  onUpdated,
}: {
  tenant: Tenant;
  onClose: () => void;
  onUpdated: (t: Tenant) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [localStatut, setLocalStatut] = useState(tenant.statut);
  const [localPlan, setLocalPlan]     = useState(tenant.plan);

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut: localStatut, plan: localPlan }),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      onUpdated(updated);
    } catch {
      // silent — keep dialog open
    } finally {
      setSaving(false);
    }
  }

  const totalActivity =
    tenant._count.bookings + tenant._count.rentals + tenant._count.packages;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {tenant.type === "COMPANY"
              ? <Building2 size={16} className="text-violet-600" />
              : <User size={16} className="text-blue-600" />
            }
            {tenant.nom}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="font-medium truncate">{tenant.email}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Téléphone</p>
              <p className="font-medium">{tenant.telephone ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Type</p>
              <p className="font-medium">{tenant.type === "COMPANY" ? "Entreprise" : "Particulier"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Inscription</p>
              <p className="font-medium">{fmtDate(tenant.created_at)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Slug</p>
              <p className="font-medium font-mono text-xs">{tenant.slug}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Modes actifs</p>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {tenant.mode.length === 0 ? (
                  <span className="text-xs text-muted-foreground">Aucun</span>
                ) : tenant.mode.map((m) => (
                  <span key={m} className="text-[11px] px-1.5 py-0.5 bg-slate-100 rounded text-slate-700">
                    {MODE_LABELS[m] ?? m}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Subscription */}
          {tenant.subscription && (
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Abonnement</p>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${(SUB_CONFIG[tenant.subscription.statut] ?? { className: "" }).className}`}>
                  {(SUB_CONFIG[tenant.subscription.statut] ?? { label: tenant.subscription.statut }).label}
                </span>
                {tenant.subscription.trial_ends_at && (
                  <span className="text-xs text-muted-foreground">
                    Essai jusqu'au {fmtDate(tenant.subscription.trial_ends_at)}
                  </span>
                )}
                {tenant.subscription.current_period_end && !tenant.subscription.trial_ends_at && (
                  <span className="text-xs text-muted-foreground">
                    Renouvellement le {fmtDate(tenant.subscription.current_period_end)}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Activity */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-blue-50 rounded-lg p-2">
              <p className="text-lg font-bold text-blue-600">{tenant._count.bookings}</p>
              <p className="text-[10px] text-muted-foreground">VTC</p>
            </div>
            <div className="bg-violet-50 rounded-lg p-2">
              <p className="text-lg font-bold text-violet-600">{tenant._count.rentals}</p>
              <p className="text-[10px] text-muted-foreground">Locations</p>
            </div>
            <div className="bg-emerald-50 rounded-lg p-2">
              <p className="text-lg font-bold text-emerald-600">{tenant._count.packages}</p>
              <p className="text-[10px] text-muted-foreground">Livraisons</p>
            </div>
          </div>

          {/* Quick actions */}
          <div className="border-t pt-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions rapides</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Statut du compte</p>
                <Select value={localStatut} onValueChange={(v) => setLocalStatut(v as typeof localStatut)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Actif</SelectItem>
                    <SelectItem value="PENDING_KYC">En attente KYC</SelectItem>
                    <SelectItem value="SUSPENDED">Suspendu</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-1">Plan</p>
                <Select value={localPlan} onValueChange={(v) => setLocalPlan(v as typeof localPlan)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="STARTER">Starter</SelectItem>
                    <SelectItem value="PRO">Pro</SelectItem>
                    <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1"
                onClick={handleSave}
                disabled={saving || (localStatut === tenant.statut && localPlan === tenant.plan)}
              >
                {saving ? "Enregistrement…" : "Enregistrer les modifications"}
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>
                Fermer
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TenantsPage() {
  const [tenants,  setTenants]  = useState<Tenant[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [selected, setSelected] = useState<Tenant | null>(null);

  // Filters
  const [q,      setQ]      = useState("");
  const [type,   setType]   = useState("");
  const [plan,   setPlan]   = useState("");
  const [statut, setStatut] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q)      params.set("q",      q);
    if (type)   params.set("type",   type);
    if (plan)   params.set("plan",   plan);
    if (statut) params.set("statut", statut);

    fetch(`/api/admin/tenants?${params}`)
      .then((r) => {
        if (!r.ok) throw new Error("Erreur chargement");
        return r.json();
      })
      .then(setTenants)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, type, plan, statut]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  function handleUpdated(updated: Tenant) {
    setTenants((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)));
    setSelected((prev) => (prev?.id === updated.id ? { ...prev, ...updated } : prev));
  }

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Abonnés</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {loading ? "Chargement…" : `${tenants.length} abonné${tenants.length > 1 ? "s" : ""} trouvé${tenants.length > 1 ? "s" : ""}`}
        </p>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher nom ou email…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
              {q && (
                <button
                  onClick={() => setQ("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <Select value={type || "all"} onValueChange={(v) => setType(v === "all" ? "" : (v ?? ""))}>
              <SelectTrigger className="h-9 text-sm w-40">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                <SelectItem value="PARTICULAR">Particulier</SelectItem>
                <SelectItem value="COMPANY">Entreprise</SelectItem>
              </SelectContent>
            </Select>

            <Select value={plan || "all"} onValueChange={(v) => setPlan(v === "all" ? "" : (v ?? ""))}>
              <SelectTrigger className="h-9 text-sm w-40">
                <SelectValue placeholder="Plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les plans</SelectItem>
                <SelectItem value="STARTER">Starter</SelectItem>
                <SelectItem value="PRO">Pro</SelectItem>
                <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statut || "all"} onValueChange={(v) => setStatut(v === "all" ? "" : (v ?? ""))}>
              <SelectTrigger className="h-9 text-sm w-44">
                <SelectValue placeholder="Statut" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                <SelectItem value="ACTIVE">Actif</SelectItem>
                <SelectItem value="PENDING_KYC">En attente KYC</SelectItem>
                <SelectItem value="SUSPENDED">Suspendu</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-red-600 text-sm">
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* Table */}
      <Card className="border-0 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-slate-50">
                {["Nom / Email", "Type", "Plan", "Statut", "Modes", "Activité", "Inscription", ""].map((h) => (
                  <th
                    key={h}
                    className="text-left text-xs font-semibold text-muted-foreground px-4 py-3 first:pl-5 last:pr-5 whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    <div className="flex items-center justify-center gap-2">
                      <div className="animate-spin w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full" />
                      Chargement…
                    </div>
                  </td>
                </tr>
              )}
              {!loading && tenants.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    Aucun abonné trouvé
                  </td>
                </tr>
              )}
              {!loading && tenants.map((tenant) => (
                <tr
                  key={tenant.id}
                  className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer"
                  onClick={() => setSelected(tenant)}
                >
                  <td className="pl-5 pr-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${tenant.type === "COMPANY" ? "bg-violet-100 text-violet-700" : "bg-blue-100 text-blue-700"}`}>
                        {tenant.nom.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate max-w-[160px]">{tenant.nom}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[160px]">{tenant.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {tenant.type === "COMPANY"
                        ? <><Building2 size={12} /> Entreprise</>
                        : <><User size={12} /> Particulier</>
                      }
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <PlanBadge plan={tenant.plan} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge statut={tenant.statut} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {tenant.mode.length === 0
                        ? <span className="text-xs text-muted-foreground">—</span>
                        : tenant.mode.map((m) => (
                          <span key={m} className="text-[10px] px-1.5 py-0.5 bg-slate-100 rounded text-slate-600">
                            {MODE_LABELS[m] ?? m}
                          </span>
                        ))
                      }
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm font-semibold">
                      {tenant._count.bookings + tenant._count.rentals + tenant._count.packages}
                    </p>
                    <p className="text-[10px] text-muted-foreground">courses totales</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {fmtDate(tenant.created_at)}
                  </td>
                  <td className="px-4 py-3 pr-5">
                    <ChevronRight size={14} className="text-muted-foreground" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Detail panel */}
      {selected && (
        <TenantDetailPanel
          tenant={selected}
          onClose={() => setSelected(null)}
          onUpdated={handleUpdated}
        />
      )}
    </div>
  );
}
