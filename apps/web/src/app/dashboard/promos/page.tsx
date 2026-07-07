"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { useLang } from "@/contexts/LanguageContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2, Copy, Check, Tag, Percent, DollarSign } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

type PromoType = "PERCENT" | "FIXED";

interface PromoCode {
  id: string;
  code: string;
  type: PromoType;
  valeur: number;
  max_utilisations: number | null;
  utilisations: number;
  date_expiration: string | null;
  actif: boolean;
  created_at: string;
}

type PromoStatus = "actif" | "expiré" | "épuisé" | "inactif";

type FormData = {
  code: string;
  type: PromoType;
  valeur: string;
  max_utilisations: string;
  date_expiration: string;
  actif: boolean;
};

const EMPTY_FORM: FormData = {
  code: "", type: "PERCENT", valeur: "", max_utilisations: "", date_expiration: "", actif: true,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getStatus(p: PromoCode): PromoStatus {
  const now = new Date();
  if (p.date_expiration && new Date(p.date_expiration) < now) return "expiré";
  if (p.max_utilisations !== null && p.utilisations >= p.max_utilisations) return "épuisé";
  if (!p.actif) return "inactif";
  return "actif";
}

const STATUS_CONFIG: Record<PromoStatus, { label: string; class: string }> = {
  actif:   { label: "Actif",   class: "bg-emerald-50 text-emerald-700" },
  expiré:  { label: "Expiré",  class: "bg-amber-50 text-amber-700" },
  épuisé:  { label: "Épuisé",  class: "bg-red-50 text-red-700" },
  inactif: { label: "Inactif", class: "bg-gray-100 text-gray-500" },
};

function fmtDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function toInputDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
}

async function apiFetch<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...opts, headers: { "Content-Type": "application/json", ...opts?.headers } });
  if (!res.ok) {
    const text = await res.text();
    let msg = text;
    try { msg = JSON.parse(text).error ?? text; } catch { /* keep raw */ }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function PromosPage() {
  const { t } = useLang();
  const [promos, setPromos]           = useState<PromoCode[]>([]);
  const [loading, setLoading]         = useState(true);
  const [open, setOpen]               = useState(false);
  const [editing, setEditing]         = useState<PromoCode | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromoCode | null>(null);
  const [form, setForm]               = useState<FormData>(EMPTY_FORM);
  const [formError, setFormError]     = useState("");
  const [saving, setSaving]           = useState(false);
  const [copiedId, setCopiedId]       = useState<string | null>(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────

  async function load() {
    try {
      setLoading(true);
      const data = await apiFetch<PromoCode[]>("/api/promos");
      setPromos(data);
    } catch {
      toast.error("Erreur lors du chargement des codes promo");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // ── Stats ──────────────────────────────────────────────────────────────────

  const stats = useMemo(() => ({
    total:           promos.length,
    actifs:          promos.filter(p => getStatus(p) === "actif").length,
    totalUtilisations: promos.reduce((sum, p) => sum + p.utilisations, 0),
  }), [promos]);

  // ── Dialog helpers ─────────────────────────────────────────────────────────

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setOpen(true);
  }

  function openEdit(p: PromoCode) {
    setEditing(p);
    setForm({
      code:             p.code,
      type:             p.type,
      valeur:           String(p.valeur),
      max_utilisations: p.max_utilisations !== null ? String(p.max_utilisations) : "",
      date_expiration:  toInputDate(p.date_expiration),
      actif:            p.actif,
    });
    setFormError("");
    setOpen(true);
  }

  function set<K extends keyof FormData>(field: K, value: FormData[K]) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  // ── Submit ─────────────────────────────────────────────────────────────────

  async function submit() {
    const code = form.code.toUpperCase().trim();
    if (!code) { setFormError("Le code est obligatoire."); return; }
    const valeur = parseFloat(form.valeur);
    if (isNaN(valeur) || valeur <= 0) { setFormError("La valeur doit être un nombre positif."); return; }
    if (form.type === "PERCENT" && valeur > 100) { setFormError("Le pourcentage ne peut pas dépasser 100."); return; }

    setSaving(true);
    setFormError("");
    try {
      const payload = {
        code,
        type:             form.type,
        valeur,
        max_utilisations: form.max_utilisations ? parseInt(form.max_utilisations, 10) : null,
        date_expiration:  form.date_expiration || null,
        actif:            form.actif,
      };

      if (editing) {
        const updated = await apiFetch<PromoCode>(`/api/promos/${editing.id}`, {
          method: "PATCH", body: JSON.stringify(payload),
        });
        setPromos(prev => prev.map(p => p.id === editing.id ? updated : p));
        toast.success("Code promo mis à jour");
      } else {
        const created = await apiFetch<PromoCode>("/api/promos", {
          method: "POST", body: JSON.stringify(payload),
        });
        setPromos(prev => [created, ...prev]);
        toast.success("Code promo créé");
      }
      setOpen(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Erreur serveur");
    } finally {
      setSaving(false);
    }
  }

  // ── Toggle actif ───────────────────────────────────────────────────────────

  async function toggleActif(p: PromoCode) {
    const next = !p.actif;
    setPromos(prev => prev.map(x => x.id === p.id ? { ...x, actif: next } : x));
    try {
      await apiFetch(`/api/promos/${p.id}`, { method: "PATCH", body: JSON.stringify({ actif: next }) });
      toast.success(next ? "Code promo activé" : "Code promo désactivé");
    } catch {
      setPromos(prev => prev.map(x => x.id === p.id ? { ...x, actif: p.actif } : x));
      toast.error("Erreur lors de la mise à jour");
    }
  }

  // ── Delete ─────────────────────────────────────────────────────────────────

  async function confirmDelete(p: PromoCode) {
    try {
      const result = await apiFetch<{ ok: boolean; deleted: boolean }>(`/api/promos/${p.id}`, { method: "DELETE" });
      if (result.deleted) {
        setPromos(prev => prev.filter(x => x.id !== p.id));
        toast.success("Code promo supprimé");
      } else {
        setPromos(prev => prev.map(x => x.id === p.id ? { ...x, actif: false } : x));
        toast.success("Code promo désactivé (déjà utilisé — historique conservé)");
      }
    } catch {
      toast.error("Erreur lors de la suppression");
    } finally {
      setDeleteTarget(null);
    }
  }

  // ── Copy to clipboard ──────────────────────────────────────────────────────

  async function copyCode(p: PromoCode) {
    try {
      await navigator.clipboard.writeText(p.code);
      setCopiedId(p.id);
      toast.success(`Code "${p.code}" copié`);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error("Impossible de copier");
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      <DashboardHeader
        title={t("title_promos")}
        subtitle={t("sub_promos")}
      />

      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total codes", value: stats.total, icon: <Tag size={14} /> },
            { label: "Codes actifs", value: stats.actifs, icon: <Check size={14} className="text-emerald-600" /> },
            { label: "Total utilisations", value: stats.totalUtilisations, icon: <Percent size={14} className="text-blue-600" /> },
          ].map(s => (
            <Card key={s.label} className="border-0 shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground flex-shrink-0">
                  {s.icon}
                </div>
                <div>
                  <p className="text-xl font-bold leading-none">{s.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-2">
          <p className="text-sm text-muted-foreground flex-1">
            {promos.length} code{promos.length > 1 ? "s" : ""}
          </p>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0" onClick={openAdd}>
            <Plus size={14} /> Nouveau code promo
          </Button>
        </div>

        {/* List */}
        <div className="grid gap-3">
          {loading && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Chargement…
              </CardContent>
            </Card>
          )}

          {!loading && promos.length === 0 && (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8 text-center text-sm text-muted-foreground">
                Aucun code promo. Créez-en un pour offrir des réductions à vos clients.
              </CardContent>
            </Card>
          )}

          {!loading && promos.map(p => {
            const status = getStatus(p);
            const statusCfg = STATUS_CONFIG[status];
            const isCopied = copiedId === p.id;
            const isExpiredOrExhausted = status === "expiré" || status === "épuisé";

            return (
              <Card key={p.id} className={`border-0 shadow-sm transition-opacity ${!p.actif || isExpiredOrExhausted ? "opacity-60" : ""}`}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">

                    {/* Left info */}
                    <div className="flex-1 space-y-2.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Code badge */}
                        <button
                          type="button"
                          onClick={() => copyCode(p)}
                          className="inline-flex items-center gap-1.5 font-mono text-sm font-bold tracking-widest bg-slate-100 text-slate-800 px-3 py-1 rounded-lg hover:bg-slate-200 transition-colors"
                          title="Cliquer pour copier"
                        >
                          {p.code}
                          {isCopied
                            ? <Check size={12} className="text-emerald-600" />
                            : <Copy size={12} className="text-slate-500" />
                          }
                        </button>

                        {/* Type badge */}
                        {p.type === "PERCENT" ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700">
                            <Percent size={10} /> {p.valeur}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-700">
                            <DollarSign size={10} /> {p.valeur.toLocaleString("fr-FR")} XOF
                          </span>
                        )}

                        {/* Status */}
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusCfg.class}`}>
                          {statusCfg.label}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          <span className="font-medium text-foreground">Utilisations : </span>
                          {p.utilisations}
                          {p.max_utilisations !== null ? ` / ${p.max_utilisations}` : " / ∞"}
                        </span>
                        {p.date_expiration && (
                          <span>
                            <span className="font-medium text-foreground">Expire le : </span>
                            {fmtDate(p.date_expiration)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Switch
                        checked={p.actif}
                        onCheckedChange={() => toggleActif(p)}
                        disabled={isExpiredOrExhausted}
                        className="data-[state=checked]:bg-blue-600"
                        title={p.actif ? "Désactiver" : "Activer"}
                      />
                      <Button
                        variant="ghost" size="icon"
                        className="w-8 h-8 text-muted-foreground hover:text-foreground"
                        onClick={() => openEdit(p)}
                        title="Modifier"
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="w-8 h-8 text-muted-foreground hover:text-red-500"
                        onClick={() => setDeleteTarget(p)}
                        title="Supprimer"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
          <strong>Comment fonctionnent les codes promo ?</strong>
          <p className="text-xs mt-1 text-blue-600">
            Les clients saisissent le code dans le widget de réservation. Une réduction en pourcentage
            s&apos;applique sur le total du trajet, un montant fixe est déduit directement.
            Un code expiré ou épuisé est automatiquement ignoré.
          </p>
        </div>
      </div>

      {/* ── Dialog Création / Édition ───────────────────────────────────────── */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Modifier le code promo" : "Nouveau code promo"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Code */}
            <div className="space-y-1.5">
              <Label>Code *</Label>
              <Input
                placeholder="ex. SUMMER20, WELCOME10…"
                value={form.code}
                onChange={e => set("code", e.target.value.toUpperCase())}
                className="font-mono tracking-widest uppercase"
                disabled={!!editing}
              />
              {!editing && (
                <p className="text-xs text-muted-foreground">Le code sera automatiquement mis en majuscules.</p>
              )}
            </div>

            {/* Type */}
            <div className="space-y-2">
              <Label>Type de réduction</Label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: "PERCENT" as PromoType, label: "Pourcentage", sub: "ex. 20 pour −20%", icon: <Percent size={14} /> },
                  { value: "FIXED"   as PromoType, label: "Montant fixe",  sub: "ex. 5000 XOF",    icon: <DollarSign size={14} /> },
                ]).map(t => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => set("type", t.value)}
                    className={`flex items-start gap-2 p-3 rounded-xl border text-sm transition-colors text-left ${
                      form.type === t.value
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <span className="mt-0.5 flex-shrink-0">{t.icon}</span>
                    <span>
                      <span className="font-semibold block">{t.label}</span>
                      <span className="text-xs opacity-70">{t.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Valeur */}
            <div className="space-y-1.5">
              <Label>{form.type === "PERCENT" ? "Pourcentage de réduction *" : "Montant de réduction (XOF) *"}</Label>
              <Input
                type="number"
                min={0}
                max={form.type === "PERCENT" ? 100 : undefined}
                step={form.type === "PERCENT" ? 1 : 100}
                placeholder={form.type === "PERCENT" ? "20" : "5000"}
                value={form.valeur}
                onChange={e => set("valeur", e.target.value)}
              />
            </div>

            {/* Max utilisations */}
            <div className="space-y-1.5">
              <Label>Nombre max d&apos;utilisations <span className="text-muted-foreground text-xs">(laisser vide = illimité)</span></Label>
              <Input
                type="number"
                min={1}
                step={1}
                placeholder="ex. 50"
                value={form.max_utilisations}
                onChange={e => set("max_utilisations", e.target.value)}
              />
            </div>

            {/* Date expiration */}
            <div className="space-y-1.5">
              <Label>Date d&apos;expiration <span className="text-muted-foreground text-xs">(optionnel)</span></Label>
              <Input
                type="date"
                value={form.date_expiration}
                min={new Date().toISOString().slice(0, 10)}
                onChange={e => set("date_expiration", e.target.value)}
              />
            </div>

            {/* Actif */}
            <div className="flex items-center justify-between rounded-xl border px-4 py-3">
              <div>
                <p className="text-sm font-medium">Activer immédiatement</p>
                <p className="text-xs text-muted-foreground">Le code sera utilisable dès sa création</p>
              </div>
              <Switch
                checked={form.actif}
                onCheckedChange={v => set("actif", v)}
                className="data-[state=checked]:bg-blue-600"
              />
            </div>

            {formError && <p className="text-xs text-red-500">{formError}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Annuler
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700" onClick={submit} disabled={saving}>
              {saving ? "Enregistrement…" : editing ? "Enregistrer" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── AlertDialog Suppression ─────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce code promo ?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && deleteTarget.utilisations > 0
                ? `Le code "${deleteTarget?.code}" a déjà été utilisé ${deleteTarget?.utilisations} fois. Il sera désactivé (l'historique est conservé).`
                : `Le code "${deleteTarget?.code}" sera définitivement supprimé.`
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 hover:bg-red-600"
              onClick={() => { if (deleteTarget) confirmDelete(deleteTarget); }}
            >
              {deleteTarget && deleteTarget.utilisations > 0 ? "Désactiver" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
