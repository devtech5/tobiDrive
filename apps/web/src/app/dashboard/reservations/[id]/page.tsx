"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { StarRating } from "@/components/ui/StarRating";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, ArrowLeft, User, Phone, MapPin, Car, Clock, Star } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type BookingStatut = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

type BookingDetail = {
  id: string;
  statut: BookingStatut;
  client_prenom: string;
  client_nom: string;
  client_telephone: string;
  client_email: string;
  client_entreprise: string | null;
  client_notes: string | null;
  depart_adresse: string;
  arrivee_adresse: string;
  distance_km: number;
  duree_minutes: number;
  date_aller: string;
  date_retour: string | null;
  tarif_total: number;
  devise: string;
  passagers: number;
  bagages: number;
  paiement_mode: string;
  paiement_statut: string;
  type_trajet: string;
  note_client: number | null;
  avis_client: string | null;
  avis_at: string | null;
  created_at: string;
  vehicle: { nom: string; type: string } | null;
  driver: { id: string; prenom: string; nom: string; telephone: string } | null;
};

const STATUS_CONFIG: Record<BookingStatut, { label: string; class: string }> = {
  PENDING:     { label: "En attente",  class: "border-amber-200 text-amber-700" },
  CONFIRMED:   { label: "Confirmée",   class: "border-blue-200 text-blue-700" },
  IN_PROGRESS: { label: "En cours",    class: "border-violet-200 text-violet-700" },
  COMPLETED:   { label: "Terminée",    class: "border-emerald-200 text-emerald-700" },
  CANCELLED:   { label: "Annulée",     class: "border-red-200 text-red-600" },
};

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState(0);
  const [avis, setAvis] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/bookings/${id}`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data) { router.push("/dashboard/reservations"); return; }
        setBooking(data);
        if (data.note_client) {
          setNote(data.note_client);
          setAvis(data.avis_client ?? "");
        }
      })
      .finally(() => setLoading(false));
  }, [id, router]);

  async function submitReview() {
    if (!note || !booking) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note, avis: avis.trim() || undefined }),
      });
      if (!res.ok) { toast.error("Erreur lors de l'enregistrement."); return; }
      const updated = await res.json();
      setBooking(prev =>
        prev
          ? { ...prev, note_client: updated.note_client, avis_client: updated.avis_client, avis_at: updated.avis_at }
          : prev,
      );
      toast.success("Avis enregistré");
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <>
        <DashboardHeader title="Réservation" subtitle="" />
        <div className="flex items-center justify-center py-24 text-muted-foreground gap-2">
          <Loader2 size={18} className="animate-spin" /> Chargement…
        </div>
      </>
    );
  }

  if (!booking) return null;

  const cfg = STATUS_CONFIG[booking.statut];
  const canReview = booking.statut === "COMPLETED";
  const alreadyReviewed = booking.note_client !== null;
  const dateAllerStr = new Date(booking.date_aller).toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const avisAtStr = booking.avis_at
    ? new Date(booking.avis_at).toLocaleDateString("fr-FR", { dateStyle: "long" })
    : null;

  return (
    <>
      <DashboardHeader title="Détail de la réservation" subtitle={booking.id} />
      <div className="flex-1 p-4 sm:p-6 space-y-4 max-w-2xl">

        <Link
          href="/dashboard/reservations"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={14} /> Retour aux réservations
        </Link>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-muted-foreground mb-1">{booking.id}</p>
                <p className="text-lg font-semibold">
                  {booking.client_prenom} {booking.client_nom}
                </p>
                <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <Phone size={12} /> {booking.client_telephone}
                </p>
                {booking.client_email && (
                  <p className="text-xs text-muted-foreground mt-0.5">{booking.client_email}</p>
                )}
                {booking.client_entreprise && (
                  <p className="text-xs text-muted-foreground mt-0.5">{booking.client_entreprise}</p>
                )}
              </div>
              <Badge className={cn("text-xs border flex-shrink-0 bg-transparent", cfg.class)}>
                {cfg.label}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-5 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Trajet</p>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Départ</p>
                  <p className="text-sm font-medium">{booking.depart_adresse}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Arrivée</p>
                  <p className="text-sm font-medium">{booking.arrivee_adresse}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground pt-1 border-t border-border/40">
              <span className="flex items-center gap-1">
                <MapPin size={11} /> {booking.distance_km} km
              </span>
              <span className="flex items-center gap-1">
                <Clock size={11} /> {booking.duree_minutes} min
              </span>
              <span>{dateAllerStr}</span>
              {booking.type_trajet === "ROUND_TRIP" && (
                <span className="text-blue-600 font-medium">Aller-retour</span>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Course</p>
              <div className="space-y-1.5">
                {booking.vehicle && (
                  <div className="flex items-center gap-2 text-sm">
                    <Car size={13} className="text-muted-foreground flex-shrink-0" />
                    {booking.vehicle.nom}
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm">
                  <User size={13} className="text-muted-foreground flex-shrink-0" />
                  {booking.passagers} passager{booking.passagers > 1 ? "s" : ""}
                  {booking.bagages > 0 && ` · ${booking.bagages} bagage${booking.bagages > 1 ? "s" : ""}`}
                </div>
                {booking.driver && (
                  <div className="flex items-center gap-2 text-sm">
                    <User size={13} className="text-muted-foreground flex-shrink-0" />
                    {booking.driver.prenom} {booking.driver.nom}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-5 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Paiement</p>
              <p className="text-2xl font-bold text-blue-700">
                {booking.tarif_total.toLocaleString("fr-FR")}{" "}
                <span className="text-base font-semibold">{booking.devise}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {booking.paiement_mode === "ONLINE" ? "Paiement en ligne" : "Auprès du chauffeur"}
              </p>
            </CardContent>
          </Card>
        </div>

        {booking.client_notes && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Notes client
              </p>
              <p className="text-sm text-muted-foreground">{booking.client_notes}</p>
            </CardContent>
          </Card>
        )}

        {canReview && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Star size={14} className="text-amber-400" />
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {alreadyReviewed ? "Avis client" : "Laisser un avis"}
                </p>
              </div>

              {alreadyReviewed ? (
                <div className="space-y-2">
                  <StarRating value={booking.note_client!} size="md" />
                  {booking.avis_client && (
                    <p className="text-sm text-muted-foreground italic">
                      &ldquo;{booking.avis_client}&rdquo;
                    </p>
                  )}
                  {avisAtStr && (
                    <p className="text-xs text-muted-foreground">Noté le {avisAtStr}</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Note *</p>
                    <StarRating value={note} onChange={setNote} size="lg" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">Avis (optionnel)</p>
                    <Textarea
                      placeholder="Commentaire du client..."
                      value={avis}
                      onChange={e => setAvis(e.target.value)}
                      rows={3}
                      className="resize-none"
                    />
                  </div>
                  <Button
                    className="bg-blue-600 hover:bg-blue-700 gap-2"
                    disabled={!note || submitting}
                    onClick={submitReview}
                  >
                    {submitting && <Loader2 size={13} className="animate-spin" />}
                    Enregistrer l&apos;avis
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
