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
import { useLang, type TKey, type Lang } from "@/contexts/LanguageContext";

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

interface Tenant {
  id: string;
  nom: string;
  email: string;
  telephone: string | null;
  type: "PARTICULAR" | "COMPANY";
  plan: "STARTER" | "PRO" | "ENTERPRISE";
  statut: "PENDING" | "ACTIVE" | "SUSPENDED";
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

function getStatutConfig(t: (key: TKey) => string): Record<string, { label: string; className: string }> {
  return {
    ACTIVE:      { label: t("lbl_active"),           className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    PENDING:     { label: t("status_pending"),        className: "bg-amber-100 text-amber-700 border-amber-200" },
    SUSPENDED:   { label: t("adt_status_suspended"),  className: "bg-red-100 text-red-700 border-red-200" },
  };
}

const PLAN_CONFIG: Record<string, { label: string; className: string }> = {
  STARTER:    { label: "Starter",    className: "bg-slate-100 text-slate-700 border-slate-200" },
  PRO:        { label: "Pro",        className: "bg-blue-100 text-blue-700 border-blue-200" },
  ENTERPRISE: { label: "Enterprise", className: "bg-violet-100 text-violet-700 border-violet-200" },
};

function getSubConfig(t: (key: TKey) => string): Record<string, { label: string; className: string }> {
  return {
    TRIALING:  { label: t("adm_sub_trialing"),  className: "bg-sky-100 text-sky-700 border-sky-200" },
    ACTIVE:    { label: t("adm_sub_active"),    className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    PAST_DUE:  { label: t("adm_sub_past_due"),  className: "bg-amber-100 text-amber-700 border-amber-200" },
    CANCELLED: { label: t("adm_sub_cancelled"), className: "bg-red-100 text-red-700 border-red-200" },
  };
}

function getModeLabels(t: (key: TKey) => string): Record<string, string> {
  return {
    VTC:      "VTC",
    LOCATION: t("nav_location_group"),
    DELIVERY: t("nav_delivery_group"),
  };
}

function fmtDate(d: string, locale: string) {
  return new Date(d).toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
}

function StatusBadge({ statut, config }: { statut: string; config: Record<string, { label: string; className: string }> }) {
  const cfg = config[statut] ?? { label: statut, className: "" };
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
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const SUB_CONFIG = getSubConfig(t);
  const MODE_LABELS = getModeLabels(t);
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
              <p className="text-xs text-muted-foreground">{t("lbl_phone")}</p>
              <p className="font-medium">{tenant.telephone ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("lbl_type")}</p>
              <p className="font-medium">{tenant.type === "COMPANY" ? t("adt_type_company") : t("adt_type_individual")}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("adt_registration")}</p>
              <p className="font-medium">{fmtDate(tenant.created_at, locale)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Slug</p>
              <p className="font-medium font-mono text-xs">{tenant.slug}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{t("adt_active_modes")}</p>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {tenant.mode.length === 0 ? (
                  <span className="text-xs text-muted-foreground">{t("adt_none")}</span>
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
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">{t("adt_subscription_section")}</p>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${(SUB_CONFIG[tenant.subscription.statut] ?? { className: "" }).className}`}>
                  {(SUB_CONFIG[tenant.subscription.statut] ?? { label: tenant.subscription.statut }).label}
                </span>
                {tenant.subscription.trial_ends_at && (
                  <span className="text-xs text-muted-foreground">
                    {t("adt_trial_until", { date: fmtDate(tenant.subscription.trial_ends_at, locale) })}
                  </span>
                )}
                {tenant.subscription.current_period_end && !tenant.subscription.trial_ends_at && (
                  <span className="text-xs text-muted-foreground">
                    {t("adt_renewal_on", { date: fmtDate(tenant.subscription.current_period_end, locale) })}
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
              <p className="text-[10px] text-muted-foreground">{t("adt_rentals_label")}</p>
            </div>
            <div className="bg-emerald-50 rounded-lg p-2">
              <p className="text-lg font-bold text-emerald-600">{tenant._count.packages}</p>
              <p className="text-[10px] text-muted-foreground">{t("adt_deliveries_label")}</p>
            </div>
          </div>

          {/* Quick actions */}
          <div className="border-t pt-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{t("adt_quick_actions")}</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">{t("adt_account_status_label")}</p>
                <Select value={localStatut} onValueChange={(v) => setLocalStatut(v as typeof localStatut)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">{t("lbl_active")}</SelectItem>
                    <SelectItem value="PENDING">{t("status_pending")}</SelectItem>
                    <SelectItem value="SUSPENDED">{t("adt_status_suspended")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <p className="text-xs text-muted-foreground mb-1">{t("par_plan_prefix")}</p>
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
                {saving ? t("adt_saving") : t("par_save_changes_btn")}
              </Button>
              <Button size="sm" variant="outline" onClick={onClose}>
                {t("liv_cmd_close")}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TenantsPage() {
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const STATUT_CONFIG = getStatutConfig(t);
  const MODE_LABELS = getModeLabels(t);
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
        if (!r.ok) throw new Error(t("adt_err_load"));
        return r.json();
      })
      .then(setTenants)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, type, plan, statut, t]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  function handleUpdated(updated: Tenant) {
    setTenants((prev) => prev.map((tn) => (tn.id === updated.id ? { ...tn, ...updated } : tn)));
    setSelected((prev) => (prev?.id === updated.id ? { ...prev, ...updated } : prev));
  }

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("adt_title")}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {loading ? t("rec_loading") : `${tenants.length} ${t("adt_found_suffix")}`}
        </p>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("adt_search_placeholder")}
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
                <SelectValue placeholder={t("lbl_type")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adt_all_types")}</SelectItem>
                <SelectItem value="PARTICULAR">{t("adt_type_individual")}</SelectItem>
                <SelectItem value="COMPANY">{t("adt_type_company")}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={plan || "all"} onValueChange={(v) => setPlan(v === "all" ? "" : (v ?? ""))}>
              <SelectTrigger className="h-9 text-sm w-40">
                <SelectValue placeholder={t("par_plan_prefix")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("adt_all_plans")}</SelectItem>
                <SelectItem value="STARTER">Starter</SelectItem>
                <SelectItem value="PRO">Pro</SelectItem>
                <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statut || "all"} onValueChange={(v) => setStatut(v === "all" ? "" : (v ?? ""))}>
              <SelectTrigger className="h-9 text-sm w-44">
                <SelectValue placeholder={t("liv_cmd_th_status")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("res_all_statuses")}</SelectItem>
                <SelectItem value="ACTIVE">{t("lbl_active")}</SelectItem>
                <SelectItem value="PENDING">{t("status_pending")}</SelectItem>
                <SelectItem value="SUSPENDED">{t("adt_status_suspended")}</SelectItem>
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
                {[t("adt_th_name_email"), t("lbl_type"), t("par_plan_prefix"), t("liv_cmd_th_status"), t("adt_th_modes"), t("adt_th_activity"), t("adt_registration"), ""].map((h) => (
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
                      {t("rec_loading")}
                    </div>
                  </td>
                </tr>
              )}
              {!loading && tenants.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-muted-foreground">
                    {t("adt_no_results")}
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
                        ? <><Building2 size={12} /> {t("adt_type_company")}</>
                        : <><User size={12} /> {t("adt_type_individual")}</>
                      }
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <PlanBadge plan={tenant.plan} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge statut={tenant.statut} config={STATUT_CONFIG} />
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
                    <p className="text-[10px] text-muted-foreground">{t("adt_total_trips")}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {fmtDate(tenant.created_at, locale)}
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
