"use client";

import { useState, useEffect, useTransition, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useLang, type Lang, type TKey } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SUPPORT_EMAIL } from "@/lib/constants";
import {
  CheckCircle2, Zap, Building2, Star, ArrowRight,
  Receipt, Package, Palette, Lock, Headphones,
  ExternalLink, CreditCard, AlertCircle, Loader2,
  Gift, Copy, Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type Plan = "STARTER" | "PRO" | "ENTERPRISE";

interface PlanConfig {
  id:       Plan;
  label:    string;
  price:    string;
  fixedPrice: boolean;
  period:   string;
  desc:     string;
  color:    string;
  bg:       string;
  border:   string;
  icon:     React.ElementType;
  features: string[];
  cta:      string;
  popular?: boolean;
}

// ─── Plans ────────────────────────────────────────────────────────────────────

function getPlans(t: (key: TKey) => string): PlanConfig[] {
  return [
    {
      id: "STARTER",
      label: t("plan_starter_label"),
      price: t("plan_starter_price"),
      fixedPrice: true,
      period: t("plan_starter_period"),
      desc: t("plan_starter_desc"),
      color: "text-slate-700",
      bg: "bg-slate-50",
      border: "border-slate-200",
      icon: Package,
      cta: t("plan_starter_cta"),
      features: [
        t("plan_starter_f1"), t("plan_starter_f2"), t("plan_starter_f3"), t("plan_starter_f4"),
        t("plan_starter_f5"), t("plan_starter_f6"), t("plan_starter_f7"),
      ],
    },
    {
      id: "PRO",
      label: t("plan_pro_label"),
      price: t("plan_pro_price"),
      fixedPrice: false,
      period: t("plan_pro_period"),
      desc: t("plan_pro_desc"),
      color: "text-blue-700",
      bg: "bg-blue-600",
      border: "border-blue-600",
      icon: Zap,
      cta: t("plan_pro_cta"),
      popular: true,
      features: [
        t("plan_pro_f1"), t("plan_pro_f2"), t("plan_pro_f3"), t("plan_pro_f4"), t("plan_pro_f5"),
        t("plan_pro_f6"), t("plan_pro_f7"), t("plan_pro_f8"), t("plan_pro_f9"),
      ],
    },
    {
      id: "ENTERPRISE",
      label: t("plan_ent_label"),
      price: t("plan_ent_price"),
      fixedPrice: true,
      period: t("plan_ent_period"),
      desc: t("plan_ent_desc"),
      color: "text-violet-700",
      bg: "bg-violet-50",
      border: "border-violet-200",
      icon: Building2,
      cta: t("plan_ent_cta"),
      features: [
        t("plan_ent_f1"), t("plan_ent_f2"), t("plan_ent_f3"), t("plan_ent_f4"),
        t("plan_ent_f5"), t("plan_ent_f6"), t("plan_ent_f7"), t("plan_ent_f8"),
      ],
    },
  ];
}

// ─── Add-ons ──────────────────────────────────────────────────────────────────

function getAddons(t: (key: TKey) => string) {
  return [
    { icon: Star,    label: t("addon_logo_label"), desc: t("addon_logo_desc"), price: "4 900 FCFA/mois" },
    { icon: Palette, label: t("addon_font_label"), desc: t("addon_font_desc"), price: "1 900 FCFA/mois" },
  ];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

function formatDate(date: string | Date | null | undefined, locale: string) {
  if (!date) return null;
  return new Date(date).toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function AbonnementPageInner() {
  const searchParams   = useSearchParams();
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const PLANS = getPlans(t);
  const ADDONS = getAddons(t);
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null);
  const [portalPending, startPortal]  = useTransition();

  // ── Subscription state fetched from /api/me ──
  const [currentPlan, setCurrentPlan]   = useState<Plan>("STARTER");
  const [subStatut, setSubStatut]       = useState<string>("TRIALING");
  const [trialEndsAt, setTrialEndsAt]   = useState<string | null>(null);
  const [periodEnd, setPeriodEnd]       = useState<string | null>(null);
  const [hasStripeId, setHasStripeId]   = useState(false);

  // ── Parrainage ──
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referrals, setReferrals] = useState<{ id: string; nom: string; statut: string }[]>([]);
  const [refCopied, setRefCopied] = useState(false);

  useEffect(() => {
    fetch("/api/me/referral")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (!data) return;
        setReferralCode(data.code);
        setReferrals(data.referrals);
      })
      .catch(() => null);
  }, []);

  const referralLink = referralCode && typeof window !== "undefined"
    ? `${window.location.origin}/onboarding?ref=${referralCode}`
    : "";

  async function copyReferralLink() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setRefCopied(true);
      toast.success(t("abo_referral_link_copied"));
      setTimeout(() => setRefCopied(false), 2000);
    } catch {
      toast.error(t("abo_referral_copy_error"));
    }
  }

  useEffect(() => {
    fetch("/api/me")
      .then(r => r.ok ? r.json() : null)
      .then((data) => {
        if (!data) return;
        const tenant = data.tenant;
        if (!tenant) return;
        const sub = tenant.subscription;
        if (sub) {
          setCurrentPlan(sub.plan ?? "STARTER");
          setSubStatut(sub.statut ?? "TRIALING");
          setTrialEndsAt(sub.trial_ends_at ?? null);
          setPeriodEnd(sub.current_period_end ?? null);
        }
        setHasStripeId(!!tenant.stripe_customer_id);
      })
      .catch(() => null);
  }, []);

  // ── Success toast after Stripe redirect ──
  useEffect(() => {
    if (searchParams.get("success") === "1") {
      toast.success(t("abo_activated_toast"));
    }
  }, [searchParams]);

  // ── Checkout ──
  async function handleCheckout(plan: Plan) {
    setLoadingPlan(plan);
    try {
      const res  = await fetch("/api/stripe/checkout", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? t("abo_checkout_error"));
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      toast.error(t("abo_network_error"));
    } finally {
      setLoadingPlan(null);
    }
  }

  // ── Portal ──
  function handlePortal() {
    startPortal(async () => {
      try {
        const res  = await fetch("/api/stripe/portal", { method: "POST" });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error ?? t("abo_portal_error"));
          return;
        }
        if (data.url) window.location.href = data.url;
      } catch {
        toast.error(t("abo_network_error"));
      }
    });
  }

  // ── Computed values for trial banner ──
  const trialEndsDate  = trialEndsAt ? new Date(trialEndsAt) : null;
  const daysLeft       = trialEndsDate
    ? Math.max(0, Math.ceil((trialEndsDate.getTime() - Date.now()) / 86_400_000))
    : null;
  const trialEndFmt    = formatDate(trialEndsAt, locale);
  const trialStartFmt  = trialEndsDate
    ? formatDate(new Date(trialEndsDate.getTime() - 14 * 86_400_000), locale)
    : null;
  const trialProgress  = daysLeft !== null ? ((14 - daysLeft) / 14) * 100 : 50;

  const currentPlanConfig = PLANS.find(p => p.id === currentPlan) ?? PLANS[0];
  const PlanIcon = currentPlanConfig.icon;

  const statusLabel: Record<string, { label: string; className: string }> = {
    TRIALING: { label: t("abo_status_trial"),    className: "bg-blue-50 text-blue-700 border border-blue-100" },
    ACTIVE:   { label: t("abo_status_active"),   className: "bg-emerald-50 text-emerald-700 border border-emerald-100" },
    PAST_DUE: { label: t("abo_status_pastdue"),  className: "bg-red-50 text-red-700 border border-red-100" },
    CANCELLED:{ label: t("abo_status_cancelled"), className: "bg-slate-100 text-slate-600 border border-slate-200" },
  };
  const statusBadge = statusLabel[subStatut] ?? statusLabel.TRIALING;

  return (
    <>
      <DashboardHeader title={t("abo_title")} subtitle={t("abo_subtitle")} />
      <div className="flex-1 p-4 sm:p-6 space-y-8 max-w-5xl w-full mx-auto">

        {/* ── Plan actuel ── */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-violet-500" />
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                <PlanIcon size={22} className="text-slate-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="text-lg font-bold">{t("abo_plan_prefix")} {currentPlanConfig.label}</h2>
                  <Badge className={cn("text-xs", statusBadge.className)}>{statusBadge.label}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  {subStatut === "TRIALING" && daysLeft !== null && (
                    <span className="flex items-center gap-1.5">
                      <AlertCircle size={13} className="text-amber-500" />
                      <span>
                        <strong className="text-amber-600">{daysLeft}</strong>
                        {" "}{t("abo_days_suffix", { date: trialEndFmt ?? "—" })}
                      </span>
                    </span>
                  )}
                  {subStatut === "ACTIVE" && periodEnd && (
                    <span>{t("abo_next_renewal_label")} <strong>{formatDate(periodEnd, locale)}</strong></span>
                  )}
                  {subStatut === "PAST_DUE" && (
                    <span className="text-red-600 flex items-center gap-1.5">
                      <AlertCircle size={13} /> {t("abo_past_due_msg")}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                {hasStripeId && (
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={handlePortal}
                    disabled={portalPending}
                  >
                    {portalPending ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                    {t("abo_manage_sub")}
                  </Button>
                )}
                {subStatut !== "ACTIVE" && currentPlan !== "PRO" && (
                  <Button
                    className="gap-2 bg-blue-600 hover:bg-blue-700"
                    onClick={() => handleCheckout("PRO")}
                    disabled={loadingPlan === "PRO"}
                  >
                    {loadingPlan === "PRO" ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                    {t("abo_upgrade_pro")}
                  </Button>
                )}
              </div>
            </div>

            {/* Barre progression essai */}
            {subStatut === "TRIALING" && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>{t("abo_trial_started", { date: trialStartFmt ?? "—" })}</span>
                  <span>{t("abo_trial_expires", { date: trialEndFmt ?? "—" })}</span>
                </div>
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-amber-400 transition-all"
                    style={{ width: `${trialProgress}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Toggle mensuel / annuel ── */}
        <div className="flex flex-col items-center gap-3">
          <h2 className="text-xl font-bold text-center">{t("abo_choose_plan")}</h2>
          <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
            {(["monthly", "annual"] as const).map(b => (
              <button
                key={b}
                onClick={() => setBilling(b)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                  billing === b ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {b === "monthly" ? t("abo_monthly") : t("abo_annual")}
                {b === "annual" && (
                  <span className="ml-1.5 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full">-20%</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Plans grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map(plan => {
            const isCurrent = plan.id === currentPlan;
            const isPopular = plan.popular;
            const Icon      = plan.icon;
            const isLoading = loadingPlan === plan.id;

            return (
              <div key={plan.id} className="relative">
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <span className="bg-blue-600 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                      {t("abo_most_popular")}
                    </span>
                  </div>
                )}

                <Card className={cn(
                  "border-2 shadow-sm h-full transition-all",
                  isCurrent ? "border-slate-300" : isPopular ? "border-blue-500 shadow-blue-100 shadow-lg" : "border-border hover:border-violet-200"
                )}>
                  <CardContent className="p-5 flex flex-col h-full">
                    {/* Header */}
                    <div className={cn("flex items-center gap-3 p-3 rounded-xl mb-4", isPopular ? "bg-blue-600" : plan.bg)}>
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", isPopular ? "bg-white/20" : "bg-white/80")}>
                        <Icon size={16} className={isPopular ? "text-white" : plan.color} />
                      </div>
                      <div>
                        <p className={cn("text-sm font-bold", isPopular ? "text-white" : plan.color)}>{plan.label}</p>
                        <p className={cn("text-[10px]", isPopular ? "text-white/70" : "text-muted-foreground")}>{plan.desc}</p>
                      </div>
                    </div>

                    {/* Prix */}
                    <div className="mb-4">
                      {plan.fixedPrice ? (
                        <>
                          <p className="text-2xl font-bold">{plan.price}</p>
                          <p className="text-xs text-muted-foreground">{plan.period}</p>
                        </>
                      ) : (
                        <>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-bold">
                              {billing === "annual"
                                ? Math.round(parseInt(plan.price.replace(/\s/g, "")) * 0.8).toLocaleString(locale)
                                : parseInt(plan.price.replace(/\s/g, "")).toLocaleString(locale)}
                            </span>
                            <span className="text-sm text-muted-foreground">FCFA</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {billing === "annual" ? t("abo_billed_annually") : plan.period}
                          </p>
                        </>
                      )}
                    </div>

                    {/* Features */}
                    <ul className="space-y-2 flex-1 mb-5">
                      {plan.features.map(f => (
                        <li key={f} className="flex items-start gap-2 text-xs">
                          <CheckCircle2 size={13} className={cn("flex-shrink-0 mt-0.5", isPopular ? "text-blue-500" : "text-emerald-500")} />
                          <span className="text-muted-foreground">{f}</span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    <Button
                      className={cn(
                        "w-full gap-2",
                        isCurrent
                          ? "bg-muted text-muted-foreground hover:bg-muted cursor-default"
                          : isPopular
                            ? "bg-blue-600 hover:bg-blue-700 text-white"
                            : plan.id === "ENTERPRISE"
                              ? "bg-violet-600 hover:bg-violet-700 text-white"
                              : "bg-slate-700 hover:bg-slate-800 text-white"
                      )}
                      disabled={isCurrent || isLoading}
                      onClick={() => {
                        if (!isCurrent) handleCheckout(plan.id);
                      }}
                    >
                      {isLoading ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : isCurrent ? (
                        t("abo_cta_current")
                      ) : (
                        <>{plan.cta} <ArrowRight size={13} /></>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>

        {/* ── Add-ons ── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <h3 className="text-base font-semibold">{t("abo_addons_title")}</h3>
            <Badge className="bg-violet-50 text-violet-700 border border-violet-100 text-xs">{t("abo_addons_badge")}</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ADDONS.map(({ icon: Icon, label, desc, price }) => (
              <Card key={label} className="border-0 shadow-sm">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-50 flex items-center justify-center flex-shrink-0">
                    <Icon size={15} className="text-violet-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{label}</p>
                    <p className="text-xs text-muted-foreground truncate">{desc}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-xs font-bold text-violet-700 whitespace-nowrap">{price}</span>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Activation add-on ${label}`)}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }), "text-xs h-6 px-2 gap-1")}
                    >
                      {t("abo_add_btn")} <ExternalLink size={10} />
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* ── Facturation ── */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Receipt size={16} className="text-blue-600" /> {t("abo_billing_title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  label: t("abo_next_payment_label"),
                  value: subStatut === "ACTIVE" && periodEnd ? formatDate(periodEnd, locale) ?? "—" : "—",
                  sub:   subStatut === "TRIALING" ? t("abo_trial_ongoing") : subStatut === "ACTIVE" ? t("abo_auto_renewal") : "—",
                },
                { label: t("abo_payment_method_label"), value: hasStripeId ? t("abo_configured") : t("abo_not_configured"), sub: hasStripeId ? t("abo_manage_via_portal") : t("abo_add_card") },
                { label: t("abo_history_label"), value: t("abo_zero_invoice"), sub: t("abo_no_payment") },
              ].map(({ label, value, sub }) => (
                <div key={label} className="p-4 rounded-xl bg-muted/40 space-y-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-semibold">{value}</p>
                  <p className="text-xs text-muted-foreground">{sub}</p>
                </div>
              ))}
            </div>

            {hasStripeId ? (
              <div className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-border">
                <CreditCard size={18} className="text-muted-foreground flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{t("abo_manage_billing_title")}</p>
                  <p className="text-xs text-muted-foreground">{t("abo_manage_billing_desc")}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 flex-shrink-0"
                  onClick={handlePortal}
                  disabled={portalPending}
                >
                  {portalPending ? <Loader2 size={13} className="animate-spin" /> : <ExternalLink size={13} />}
                  {t("abo_stripe_portal_btn")}
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-border">
                <CreditCard size={18} className="text-muted-foreground flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{t("abo_add_payment_title")}</p>
                  <p className="text-xs text-muted-foreground">{t("abo_add_payment_desc")}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 flex-shrink-0"
                  onClick={() => handleCheckout("PRO")}
                  disabled={loadingPlan === "PRO"}
                >
                  {loadingPlan === "PRO" ? <Loader2 size={13} className="animate-spin" /> : <CreditCard size={13} />}
                  {t("abo_configure_btn")}
                </Button>
              </div>
            )}

            {/* Empty state factures */}
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-3 bg-muted/30 border-b border-border">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t("abo_invoice_history_label")}</p>
              </div>
              <div className="px-4 py-8 text-center">
                <Receipt size={28} className="mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">{t("abo_no_invoice")}</p>
                <p className="text-xs text-muted-foreground mt-1">{t("abo_no_invoice_sub")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Parrainage ── */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Gift size={16} className="text-blue-600" />
              {t("abo_referral_title")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-muted-foreground">
              {t("abo_referral_desc")}
            </p>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/40 border border-border">
              <p className="flex-1 text-xs font-mono text-muted-foreground truncate">
                {referralLink || t("rec_loading")}
              </p>
              <Button size="sm" variant="outline" className="gap-1.5 flex-shrink-0" onClick={copyReferralLink} disabled={!referralLink}>
                {refCopied ? <><Check size={13} /> {t("abo_copied")}</> : <><Copy size={13} /> {t("abo_copy")}</>}
              </Button>
            </div>

            {referrals.length > 0 && (
              <div className="rounded-xl border border-border overflow-hidden">
                <div className="px-4 py-2.5 bg-muted/30 border-b border-border">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    {referrals.length} {t("abo_referrals_count")}
                  </p>
                </div>
                <div className="divide-y divide-border">
                  {referrals.map(r => (
                    <div key={r.id} className="px-4 py-2.5 flex items-center justify-between">
                      <p className="text-sm font-medium">{r.nom}</p>
                      <Badge
                        variant="outline"
                        className={cn("text-xs", r.statut === "REWARDED" ? "text-emerald-600 border-emerald-200" : "text-amber-600 border-amber-200")}
                      >
                        {r.statut === "REWARDED" ? t("abo_referral_rewarded") : t("abo_referral_pending")}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Support ── */}
        <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-violet-50">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center flex-shrink-0">
              <Headphones size={18} className="text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{t("abo_support_title")}</p>
              <p className="text-xs text-muted-foreground">{t("abo_support_desc")}</p>
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Support — demande d'assistance")}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-1.5 flex-shrink-0 bg-white")}
            >
              <Lock size={12} /> {t("abo_contact_support")}
            </a>
          </CardContent>
        </Card>

      </div>
    </>
  );
}

export default function AbonnementPage() {
  return (
    <Suspense fallback={null}>
      <AbonnementPageInner />
    </Suspense>
  );
}
