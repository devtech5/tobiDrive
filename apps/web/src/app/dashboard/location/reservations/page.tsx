"use client";

import { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CalendarDays, Car, User, Phone, Key, TrendingUp, Clock,
  Loader2, CalendarRange, CheckCircle, XCircle, AlertCircle, Play, Trash2,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────────

type RentalStatus = "PENDING" | "CONFIRMED" | "ACTIVE" | "COMPLETED" | "CANCELLED";
type CautionStatus = "PENDING" | "BLOCKED" | "RELEASED";
type PaymentMode = "ONLINE" | "DRIVER";

interface RentalVehicle {
  id: string;
  nom: string;
  type: string;
}

interface RentalOrder {
  id: string;
  tenant_id: string;
  vehicle_id: string;
  vehicle?: RentalVehicle;
  conducteur_prenom: string;
  conducteur_nom: string;
  conducteur_telephone: string;
  conducteur_email?: string | null;
  conducteur_permis: string;
  pickup_datetime: string;
  return_datetime: string;
  pickup_adresse: string;
  return_adresse: string;
  meme_lieu_retour: boolean;
  duree_jours: number;
  tarif_total: number;
  caution: number | null;
  caution_statut: CautionStatus;
  devise: string;
  paiement_mode: PaymentMode;
  statut: RentalStatus;
  created_at: string;
}

// ─── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<RentalStatus, {
  label: string;
  icon: React.ElementType;
  badgeClass: string;
  dotClass: string;
}> = {
  PENDING:   { label: "En attente",  icon: AlertCircle,  badgeClass: "border-amber-300 text-amber-700 bg-amber-50",  dotClass: "bg-amber-400" },
  CONFIRMED: { label: "Confirmée",   icon: CheckCircle,  badgeClass: "border-blue-300 text-blue-700 bg-blue-50",     dotClass: "bg-blue-500"  },
  ACTIVE:    { label: "En cours",    icon: Play,         badgeClass: "border-emerald-300 text-emerald-700 bg-emerald-50", dotClass: "bg-emerald-500" },
  COMPLETED: { label: "Terminée",    icon: CheckCircle,  badgeClass: "border-gray-300 text-gray-500 bg-gray-50",     dotClass: "bg-gray-400"  },
  CANCELLED: { label: "Annulée",     icon: XCircle,      badgeClass: "border-red-300 text-red-600 bg-red-50",        dotClass: "bg-red-500"   },
};

const STATUS_TRANSITIONS: Record<RentalStatus, { label: string; next: RentalStatus; class: string }[]> = {
  PENDING:   [
    { label: "Confirmer",  next: "CONFIRMED", class: "bg-blue-600 hover:bg-blue-700 text-white" },
    { label: "Annuler",    next: "CANCELLED", class: "bg-red-500 hover:bg-red-600 text-white" },
  ],
  CONFIRMED: [
    { label: "Démarrer la location", next: "ACTIVE",    class: "bg-emerald-600 hover:bg-emerald-700 text-white" },
    { label: "Annuler",              next: "CANCELLED", class: "bg-red-500 hover:bg-red-600 text-white" },
  ],
  ACTIVE:    [
    { label: "Marquer terminée", next: "COMPLETED", class: "bg-gray-700 hover:bg-gray-800 text-white" },
  ],
  COMPLETED: [],
  CANCELLED: [],
};

const CAUTION_LABELS: Record<CautionStatus, string> = {
  PENDING:  "En attente",
  BLOCKED:  "Bloquée",
  RELEASED: "Libérée",
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function formatDateShort(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
}

function isThisMonth(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function LocationReservationsPage() {
  const { data: storeData } = useStore();
  const devise = storeData.settings.devise || "XOF";

  const [rentals, setRentals] = useState<RentalOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatut, setFilterStatut] = useState<RentalStatus | "all">("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RentalOrder | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/locations");
      if (r.ok) setRentals(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  // ── Stats ──
  const thisMonthRentals = rentals.filter(r => isThisMonth(r.created_at));
  const activeCount      = rentals.filter(r => r.statut === "ACTIVE").length;
  const monthRevenue     = thisMonthRentals
    .filter(r => r.statut === "COMPLETED" || r.statut === "ACTIVE")
    .reduce((sum, r) => sum + r.tarif_total, 0);

  // ── Filtering ──
  const filtered = useMemo(() => {
    return rentals.filter(r => {
      if (filterStatut !== "all" && r.statut !== filterStatut) return false;
      if (filterDateFrom) {
        const d = new Date(r.pickup_datetime);
        if (d < new Date(filterDateFrom)) return false;
      }
      if (filterDateTo) {
        const d = new Date(r.pickup_datetime);
        if (d > new Date(filterDateTo + "T23:59:59")) return false;
      }
      return true;
    });
  }, [rentals, filterStatut, filterDateFrom, filterDateTo]);

  const activeRental = detailId ? rentals.find(r => r.id === detailId) ?? null : null;

  async function handleStatusChange(id: string, statut: RentalStatus) {
    setStatusUpdating(id);
    try {
      const r = await fetch(`/api/locations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut }),
      });
      if (r.ok) {
        const updated = await r.json();
        setRentals(prev => prev.map(x => x.id === id ? { ...x, ...updated } : x));
        toast.success(`Statut mis à jour : ${STATUS_CONFIG[statut].label}`);
        if (detailId === id) setDetailId(null);
      } else {
        toast.error("Erreur lors de la mise à jour.");
      }
    } finally {
      setStatusUpdating(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/locations/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success("Réservation supprimée");
      setRentals(prev => prev.filter(x => x.id !== deleteTarget.id));
      setDetailId(null);
    }
    setDeleteTarget(null);
  }

  const hasDateFilter = !!filterDateFrom || !!filterDateTo;

  return (
    <>
      <DashboardHeader title="Réservations de location" subtitle="Gérez toutes vos réservations de véhicules à la location" />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        {/* ── Stats ── */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <CalendarDays size={14} className="text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Ce mois</p>
              </div>
              <p className="text-xl font-bold">{thisMonthRentals.length}</p>
              <p className="text-xs text-muted-foreground">location{thisMonthRentals.length !== 1 ? "s" : ""}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Car size={14} className="text-emerald-500" />
                <p className="text-xs text-muted-foreground">En cours</p>
              </div>
              <p className="text-xl font-bold text-emerald-600">{activeCount}</p>
              <p className="text-xs text-muted-foreground">véhicule{activeCount !== 1 ? "s" : ""} loué{activeCount !== 1 ? "s" : ""}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp size={14} className="text-blue-500" />
                <p className="text-xs text-muted-foreground">Revenus mois</p>
              </div>
              <p className="text-lg font-bold text-blue-600 truncate">
                {monthRevenue.toLocaleString()} {devise}
              </p>
              <p className="text-xs text-muted-foreground">facturé</p>
            </CardContent>
          </Card>
        </div>

        {/* ── Filtres statut ── */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="overflow-x-auto -mx-1 px-1">
            <div className="flex items-center gap-1 sm:gap-1.5 bg-background border border-border rounded-xl px-1 py-1 min-w-max">
              {([
                { value: "all",       label: "Toutes" },
                { value: "PENDING",   label: "Attente" },
                { value: "CONFIRMED", label: "Confirmées" },
                { value: "ACTIVE",    label: "En cours" },
                { value: "COMPLETED", label: "Terminées" },
                { value: "CANCELLED", label: "Annulées" },
              ] as const).map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setFilterStatut(value)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${filterStatut === value ? "bg-blue-600 text-white" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {label}
                  <span className="ml-1 opacity-70">
                    {value === "all" ? rentals.length : rentals.filter(r => r.statut === value).length}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Filtre dates ── */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <CalendarDays size={13} className="text-muted-foreground flex-shrink-0" />
            <span className="text-xs text-muted-foreground">Prise en charge :</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Input
              type="date" className="w-36 text-xs h-8"
              value={filterDateFrom}
              onChange={e => setFilterDateFrom(e.target.value)}
            />
            <span className="text-xs text-muted-foreground">→</span>
            <Input
              type="date" className="w-36 text-xs h-8"
              value={filterDateTo}
              onChange={e => setFilterDateTo(e.target.value)}
            />
            {hasDateFilter && (
              <Button
                variant="ghost" size="sm" className="h-8 text-xs text-muted-foreground hover:text-foreground px-2"
                onClick={() => { setFilterDateFrom(""); setFilterDateTo(""); }}
              >
                Effacer
              </Button>
            )}
          </div>
        </div>

        {/* ── Table ── */}
        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> Chargement…
          </div>
        ) : (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      {["Véhicule", "Conducteur", "Prise en charge", "Restitution", "Durée", "Montant", "Caution", "Statut", ""].map(h => (
                        <th
                          key={h}
                          className="text-left text-xs font-medium text-muted-foreground px-4 py-3 first:pl-6 last:pr-4 whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center">
                          <CalendarRange size={28} className="mx-auto text-muted-foreground/30 mb-3" />
                          <p className="text-sm text-muted-foreground">Aucune réservation dans cette catégorie.</p>
                        </td>
                      </tr>
                    )}
                    {filtered.map(r => {
                      const cfg = STATUS_CONFIG[r.statut];
                      const Icon = cfg.icon;
                      return (
                        <tr
                          key={r.id}
                          className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer"
                          onClick={() => setDetailId(r.id)}
                        >
                          <td className="pl-6 pr-4 py-3.5">
                            <p className="text-sm font-medium whitespace-nowrap">
                              {r.vehicle?.nom ?? "—"}
                            </p>
                            <p className="text-xs text-muted-foreground">{r.vehicle?.type}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-sm font-medium whitespace-nowrap">
                              {r.conducteur_prenom} {r.conducteur_nom}
                            </p>
                            <p className="text-xs text-muted-foreground">{r.conducteur_telephone}</p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                            <Clock size={11} className="inline mr-1" />
                            {formatDateShort(r.pickup_datetime)}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                            {formatDateShort(r.return_datetime)}
                          </td>
                          <td className="px-4 py-3.5 text-sm whitespace-nowrap">
                            {r.duree_jours}j
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold whitespace-nowrap">
                            {r.tarif_total.toLocaleString()} {r.devise}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {r.caution ? (
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                r.caution_statut === "BLOCKED"  ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                r.caution_statut === "RELEASED" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                                "bg-gray-50 text-gray-500 border border-gray-200"
                              }`}>
                                <Key size={9} className="inline mr-1" />
                                {CAUTION_LABELS[r.caution_statut]}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge className={`inline-flex items-center gap-1 text-xs border ${cfg.badgeClass} whitespace-nowrap`}>
                              <Icon size={10} />{cfg.label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 pr-4" onClick={e => e.stopPropagation()}>
                            {STATUS_TRANSITIONS[r.statut].length > 0 && (
                              <Select
                                value={r.statut}
                                onValueChange={v => handleStatusChange(r.id, v as RentalStatus)}
                              >
                                <SelectTrigger className="h-7 text-xs w-32">
                                  {statusUpdating === r.id
                                    ? <Loader2 size={11} className="animate-spin mr-1" />
                                    : <SelectValue />}
                                </SelectTrigger>
                                <SelectContent>
                                  {STATUS_TRANSITIONS[r.statut].map(t => (
                                    <SelectItem key={t.next} value={t.next} className="text-xs">
                                      {t.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ─── Dialog Détail ─────────────────────────────────────────────────────── */}
      <Dialog open={!!detailId} onOpenChange={open => { if (!open) setDetailId(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {activeRental && (() => {
            const cfg = STATUS_CONFIG[activeRental.statut];
            const Icon = cfg.icon;
            const transitions = STATUS_TRANSITIONS[activeRental.statut];
            return (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between gap-4 pr-6">
                    <div>
                      <p className="font-mono text-xs text-muted-foreground mb-1">{activeRental.id}</p>
                      <DialogTitle className="text-base">
                        {activeRental.conducteur_prenom} {activeRental.conducteur_nom}
                      </DialogTitle>
                    </div>
                    <Badge className={`inline-flex items-center gap-1 text-xs border flex-shrink-0 ${cfg.badgeClass}`}>
                      <Icon size={10} />{cfg.label}
                    </Badge>
                  </div>
                </DialogHeader>

                <div className="space-y-4">
                  {/* Conducteur */}
                  <div className="bg-muted/40 rounded-xl p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Conducteur</p>
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <User size={13} className="text-muted-foreground" />
                      {activeRental.conducteur_prenom} {activeRental.conducteur_nom}
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Phone size={13} />{activeRental.conducteur_telephone}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-2">
                      <Key size={11} /> Permis : {activeRental.conducteur_permis}
                    </p>
                  </div>

                  {/* Véhicule + dates */}
                  <div className="bg-muted/40 rounded-xl p-3 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Véhicule & Dates</p>
                    <div className="flex items-center gap-2">
                      <Car size={13} className="text-muted-foreground" />
                      <p className="text-sm font-medium">{activeRental.vehicle?.nom ?? "—"}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs mt-2">
                      <div>
                        <p className="text-muted-foreground mb-0.5">Prise en charge</p>
                        <p className="font-medium">{formatDate(activeRental.pickup_datetime)}</p>
                        <p className="text-muted-foreground truncate mt-0.5">{activeRental.pickup_adresse}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground mb-0.5">Restitution</p>
                        <p className="font-medium">{formatDate(activeRental.return_datetime)}</p>
                        <p className="text-muted-foreground truncate mt-0.5">
                          {activeRental.meme_lieu_retour ? "Même lieu" : activeRental.return_adresse}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1 border-t border-border/40">
                      <Clock size={11} className="text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Durée : </span>
                      <span className="text-xs font-semibold">{activeRental.duree_jours} jour{activeRental.duree_jours !== 1 ? "s" : ""}</span>
                    </div>
                  </div>

                  {/* Tarif */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-muted/40 rounded-xl p-3">
                      <p className="text-xs text-muted-foreground mb-1">Montant total</p>
                      <p className="text-lg font-bold text-blue-700">
                        {activeRental.tarif_total.toLocaleString()} {activeRental.devise}
                      </p>
                      <p className="text-xs text-muted-foreground">{activeRental.paiement_mode === "ONLINE" ? "En ligne" : "Chauffeur"}</p>
                    </div>
                    {activeRental.caution !== null && (
                      <div className="bg-muted/40 rounded-xl p-3">
                        <p className="text-xs text-muted-foreground mb-1">Caution</p>
                        <p className="text-lg font-bold">{activeRental.caution.toLocaleString()} {activeRental.devise}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                          activeRental.caution_statut === "BLOCKED"  ? "bg-amber-50 text-amber-700" :
                          activeRental.caution_statut === "RELEASED" ? "bg-emerald-50 text-emerald-700" :
                          "bg-gray-50 text-gray-500"
                        }`}>
                          {CAUTION_LABELS[activeRental.caution_statut]}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Changement statut */}
                  {transitions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Changer le statut</p>
                      <div className="flex gap-2 flex-wrap">
                        {transitions.map(t => (
                          <Button
                            key={t.next}
                            size="sm"
                            className={`flex-1 ${t.class}`}
                            disabled={statusUpdating === activeRental.id}
                            onClick={() => handleStatusChange(activeRental.id, t.next)}
                          >
                            {statusUpdating === activeRental.id && <Loader2 size={12} className="animate-spin mr-1" />}
                            {t.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <DialogFooter className="border-t border-border pt-4 gap-2 mt-2">
                  <Button
                    variant="outline" size="sm"
                    className="gap-1.5 text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => { setDetailId(null); setDeleteTarget(activeRental); }}
                  >
                    <Trash2 size={13} /> Supprimer
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ─── AlertDialog Suppression ──────────────────────────────────────────── */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette réservation ?</AlertDialogTitle>
            <AlertDialogDescription>
              La réservation de{" "}
              <strong>{deleteTarget?.conducteur_prenom} {deleteTarget?.conducteur_nom}</strong> sera définitivement supprimée.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={handleDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
