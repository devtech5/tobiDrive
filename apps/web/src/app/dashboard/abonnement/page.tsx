"use client";

import { useState } from "react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2, Zap, Building2, Star, ArrowRight,
  Receipt, Package, Globe, Palette, Lock, Headphones,
  ExternalLink, CreditCard, AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type Plan = "STARTER" | "PRO" | "ENTERPRISE";

interface PlanConfig {
  id:       Plan;
  label:    string;
  price:    string;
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

const PLANS: PlanConfig[] = [
  {
    id: "STARTER",
    label: "Starter",
    price: "Gratuit",
    period: "14 jours d'essai",
    desc: "Pour découvrir et tester la plateforme",
    color: "text-slate-700",
    bg: "bg-slate-50",
    border: "border-slate-200",
    icon: Package,
    cta: "Plan actuel",
    features: [
      "Jusqu'à 10 véhicules",
      "Jusqu'à 10 chauffeurs",
      "1 widget intégrable",
      "5 codes promo actifs",
      "Notifications Email + SMS",
      "Rapports mensuels basiques",
      "Support standard 48h",
    ],
  },
  {
    id: "PRO",
    label: "Pro",
    price: "29 900",
    period: "FCFA / mois",
    desc: "Pour les opérateurs en croissance",
    color: "text-blue-700",
    bg: "bg-blue-600",
    border: "border-blue-600",
    icon: Zap,
    cta: "Passer à Pro",
    popular: true,
    features: [
      "Véhicules illimités",
      "Chauffeurs illimités",
      "Widgets illimités",
      "Codes promo illimités",
      "Notifications WhatsApp",
      "Rapports avancés toutes périodes",
      "Facturation PDF automatique",
      "Tracking GPS temps réel",
      "Support prioritaire 24h",
    ],
  },
  {
    id: "ENTERPRISE",
    label: "Enterprise",
    price: "Sur mesure",
    period: "Contrat annuel",
    desc: "Pour les grandes flottes et groupes",
    color: "text-violet-700",
    bg: "bg-violet-50",
    border: "border-violet-200",
    icon: Building2,
    cta: "Nous contacter",
    features: [
      "Tout Pro inclus",
      "Superviseurs illimités",
      "Comptes utilisateurs illimités",
      "API publique",
      "Facturation B2B groupée",
      "Intégration mobile money",
      "KYC entreprise dédié",
      "Manager de compte dédié",
      "SLA 99,9% garanti",
    ],
  },
];

// ─── Add-ons ──────────────────────────────────────────────────────────────────

const ADDONS = [
  { icon: Star,    label: "Retirer le logo Tobi Drive",    desc: "White-label complet sur le widget et la landing page",  price: "4 900 FCFA/mois" },
  { icon: Globe,   label: "Sous-domaine personnalisé",      desc: "[votre-nom].tobidrive.com",                              price: "1 900 FCFA/mois" },
  { icon: Globe,   label: "Domaine custom",                 desc: "Connectez votre propre nom de domaine",                  price: "4 900 FCFA/mois" },
  { icon: Palette, label: "Police propriétaire",            desc: "Uploadez la police de votre marque",                     price: "1 900 FCFA/mois" },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AbonnementPage() {
  const currentPlan: Plan = "STARTER";
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");

  const daysLeft = 7;
  const trialEnd = "22/07/2026";

  return (
    <>
      <DashboardHeader title="Abonnement" subtitle="Gérez votre plan et votre facturation" />
      <div className="flex-1 p-4 sm:p-6 space-y-8 max-w-5xl w-full mx-auto">

        {/* ── Plan actuel ── */}
        <Card className="border-0 shadow-sm overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-violet-500" />
          <CardContent className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center flex-shrink-0">
                <Package size={22} className="text-slate-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="text-lg font-bold">Plan Starter</h2>
                  <Badge className="bg-blue-50 text-blue-700 border border-blue-100 text-xs">Essai gratuit</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <AlertCircle size={13} className="text-amber-500" />
                    <span><strong className="text-amber-600">{daysLeft} jours</strong> restants — expire le {trialEnd}</span>
                  </span>
                </div>
              </div>
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0">
                <Zap size={14} /> Passer à Pro
              </Button>
            </div>

            {/* Barre progression essai */}
            <div className="mt-4">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Essai démarré le 08/07/2026</span>
                <span>Expire le {trialEnd}</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-amber-400 transition-all"
                  style={{ width: `${((14 - daysLeft) / 14) * 100}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Toggle mensuel / annuel ── */}
        <div className="flex flex-col items-center gap-3">
          <h2 className="text-xl font-bold text-center">Choisissez votre plan</h2>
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
                {b === "monthly" ? "Mensuel" : "Annuel"}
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
            const Icon = plan.icon;

            return (
              <div key={plan.id} className="relative">
                {isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <span className="bg-blue-600 text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide">
                      Le plus populaire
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
                      {plan.price === "Gratuit" || plan.price === "Sur mesure" ? (
                        <>
                          <p className="text-2xl font-bold">{plan.price}</p>
                          <p className="text-xs text-muted-foreground">{plan.period}</p>
                        </>
                      ) : (
                        <>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-bold">
                              {billing === "annual"
                                ? Math.round(parseInt(plan.price.replace(/\s/g, "")) * 0.8).toLocaleString()
                                : parseInt(plan.price.replace(/\s/g, "")).toLocaleString()}
                            </span>
                            <span className="text-sm text-muted-foreground">FCFA</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {billing === "annual" ? "/ mois, facturé annuellement" : plan.period}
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
                      disabled={isCurrent}
                      onClick={() => {
                        if (!isCurrent) toast.info(`Redirection vers le paiement ${plan.label}…`);
                      }}
                    >
                      {isCurrent ? "Plan actuel" : (
                        <>
                          {plan.cta} <ArrowRight size={13} />
                        </>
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
            <h3 className="text-base font-semibold">Add-ons disponibles</h3>
            <Badge className="bg-violet-50 text-violet-700 border border-violet-100 text-xs">Disponibles sur tous les plans</Badge>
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
                    <Button size="sm" variant="outline" className="text-xs h-6 px-2 gap-1">
                      Ajouter <ExternalLink size={10} />
                    </Button>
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
              <Receipt size={16} className="text-blue-600" /> Facturation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { label: "Prochain paiement",  value: "—",              sub: "Essai gratuit en cours" },
                { label: "Mode de paiement",   value: "Non configuré",  sub: "Ajoutez une carte bancaire" },
                { label: "Historique",          value: "0 facture",      sub: "Aucun paiement effectué" },
              ].map(({ label, value, sub }) => (
                <div key={label} className="p-4 rounded-xl bg-muted/40 space-y-1">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-sm font-semibold">{value}</p>
                  <p className="text-xs text-muted-foreground">{sub}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-border">
              <CreditCard size={18} className="text-muted-foreground flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium">Ajouter un moyen de paiement</p>
                <p className="text-xs text-muted-foreground">Carte Visa, Mastercard · Orange Money · Wave · MTN MoMo</p>
              </div>
              <Button size="sm" variant="outline" className="gap-1.5 flex-shrink-0">
                <CreditCard size={13} /> Configurer
              </Button>
            </div>

            {/* Empty state factures */}
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-4 py-3 bg-muted/30 border-b border-border">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Historique des factures</p>
              </div>
              <div className="px-4 py-8 text-center">
                <Receipt size={28} className="mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">Aucune facture pour le moment</p>
                <p className="text-xs text-muted-foreground mt-1">Vos factures apparaîtront ici après votre premier paiement</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Support ── */}
        <Card className="border-0 shadow-sm bg-gradient-to-br from-blue-50 to-violet-50">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center flex-shrink-0">
              <Headphones size={18} className="text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">Besoin d&apos;aide pour choisir votre plan ?</p>
              <p className="text-xs text-muted-foreground">Notre équipe est disponible pour répondre à vos questions et vous aider à choisir la formule adaptée.</p>
            </div>
            <Button size="sm" variant="outline" className="gap-1.5 flex-shrink-0 bg-white">
              <Lock size={12} /> Contacter le support
            </Button>
          </CardContent>
        </Card>

      </div>
    </>
  );
}
