"use client";

import { useState, useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  User, Phone, Camera, AlertCircle,
  Save, ChevronRight, Loader2, Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

type KycStatus = "PENDING_KYC" | "ACTIVE" | "SUSPENDED";

const KYC_CONFIG: Record<KycStatus, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  PENDING_KYC: { label: "Vérification en attente",   color: "text-amber-700",   bg: "bg-amber-50 border-amber-200",     icon: AlertCircle },
  ACTIVE:      { label: "Compte vérifié",             color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", icon: AlertCircle },
  SUSPENDED:   { label: "Compte suspendu",            color: "text-red-700",     bg: "bg-red-50 border-red-200",         icon: AlertCircle },
};

export default function ProfilPage() {
  const { user, isLoaded } = useUser();
  const router   = useRouter();
  const { data, refresh } = useStore();
  const tenant   = data.tenant;

  const [firstName, setFirstName]   = useState("");
  const [nom, setNom]               = useState("");
  const [telephone, setTelephone]   = useState("");
  const [saving, setSaving]         = useState(false);
  const [dirty, setDirty]           = useState(false);

  const avatarRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [kycStatus, setKycStatus] = useState<KycStatus>("PENDING_KYC");

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText]               = useState("");
  const [deleting, setDeleting]                   = useState(false);

  useEffect(() => {
    if (!isLoaded || !user) return;
    setFirstName(user.firstName ?? "");
    setNom(tenant.nom);
    fetch("/api/me").then(r => r.json()).then(({ tenant: t }) => {
      if (t?.telephone) setTelephone(t.telephone);
      if (t?.statut)    setKycStatus(t.statut as KycStatus);
    });
  }, [isLoaded, user, tenant.nom]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("Image trop volumineuse (max 10 Mo)"); return; }
    setUploadingAvatar(true);
    try {
      await user?.setProfileImage({ file });
      toast.success("Photo de profil mise à jour");
    } catch {
      toast.error("Erreur lors du changement de photo");
    } finally {
      setUploadingAvatar(false);
      if (avatarRef.current) avatarRef.current.value = "";
    }
  }

  async function save() {
    setSaving(true);
    try {
      await user?.update({ firstName });
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom, telephone }),
      });
      if (!res.ok) throw new Error();
      await refresh();
      setDirty(false);
      toast.success("Profil enregistré");
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await user?.delete();
      router.push("/");
    } catch {
      toast.error("Erreur lors de la suppression du compte");
      setDeleting(false);
    }
  }

  const emailAddress = user?.primaryEmailAddress?.emailAddress ?? "";

  const displayName = tenant.type === "COMPANY"
    ? tenant.nom
    : [firstName, nom].filter(Boolean).join(" ") || "Opérateur";
  const initials = displayName.split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "OP";

  const kycCfg  = KYC_CONFIG[kycStatus];
  const KycIcon = kycCfg.icon;

  if (!isLoaded) {
    return (
      <>
        <DashboardHeader title="Mon profil" subtitle="Gérez vos informations personnelles" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 size={24} className="animate-spin text-muted-foreground" />
        </div>
      </>
    );
  }

  return (
    <>
      <DashboardHeader title="Mon profil" subtitle="Gérez vos informations personnelles" />
      <div className="flex-1 p-4 sm:p-6 space-y-6 max-w-3xl w-full mx-auto">

        {/* ── Avatar + statut ── */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              <div className="relative flex-shrink-0">
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={handleAvatarChange}
                />
                {user?.imageUrl ? (
                  <img src={user.imageUrl} alt="avatar" className="w-20 h-20 rounded-2xl object-cover" />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-blue-600 flex items-center justify-center text-white text-2xl font-bold">
                    {initials}
                  </div>
                )}
                <button
                  onClick={() => avatarRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border-2 border-border shadow-sm flex items-center justify-center hover:bg-muted/50 transition-colors disabled:opacity-50"
                >
                  {uploadingAvatar
                    ? <Loader2 size={11} className="animate-spin text-muted-foreground" />
                    : <Camera size={12} className="text-muted-foreground" />
                  }
                </button>
              </div>

              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-lg font-bold">{displayName}</h2>
                {emailAddress && <p className="text-sm text-muted-foreground">{emailAddress}</p>}
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-2">
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                    {tenant.type === "COMPANY" ? "Entreprise" : "Particulier"}
                  </span>
                  <Link href="/dashboard/abonnement">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100 font-medium cursor-pointer hover:bg-violet-100 transition-colors flex items-center gap-1">
                      Plan {tenant.plan} <ChevronRight size={10} />
                    </span>
                  </Link>
                </div>
              </div>

              <div className={cn("flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium flex-shrink-0", kycCfg.bg, kycCfg.color)}>
                <KycIcon size={13} />
                {kycCfg.label}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Informations générales ── */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <User size={16} className="text-blue-600" /> Informations générales
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Prénom</Label>
                <Input
                  placeholder="Kouamé"
                  value={firstName}
                  onChange={e => { setFirstName(e.target.value); setDirty(true); }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{tenant.type === "COMPANY" ? "Nom de l'entreprise" : "Nom"}</Label>
                <Input
                  placeholder={tenant.type === "COMPANY" ? "SARL Mon Taxi" : "Bamba"}
                  value={nom}
                  onChange={e => { setNom(e.target.value); setDirty(true); }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5"><Phone size={12} /> Téléphone</Label>
              <Input
                placeholder="+225 07 00 00 00 00"
                value={telephone}
                onChange={e => { setTelephone(e.target.value); setDirty(true); }}
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              {dirty && <p className="text-xs text-amber-600 font-medium">● Modifications non enregistrées</p>}
              <Button
                className={cn("gap-2 bg-blue-600 hover:bg-blue-700 ml-auto", !dirty && "opacity-60")}
                onClick={save}
                disabled={!dirty || saving}
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Enregistrer
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── Zone de danger ── */}
        <Card className="border border-red-100 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-red-600 flex items-center gap-2">
              <AlertCircle size={16} /> Zone de danger
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Supprimer le compte</p>
                <p className="text-xs text-muted-foreground">Action irréversible — toutes vos données seront supprimées définitivement.</p>
              </div>
              {!showDeleteConfirm && (
                <Button size="sm" variant="outline"
                  className="text-red-500 border-red-200 hover:bg-red-50 flex-shrink-0 gap-1.5"
                  onClick={() => setShowDeleteConfirm(true)}>
                  <Trash2 size={13} /> Supprimer
                </Button>
              )}
            </div>

            {showDeleteConfirm && (
              <div className="mt-4 space-y-3 border-t border-red-100 pt-4">
                <p className="text-sm text-red-600">
                  Tapez <strong>SUPPRIMER</strong> pour confirmer la suppression définitive de votre compte :
                </p>
                <Input
                  value={deleteText}
                  onChange={e => setDeleteText(e.target.value)}
                  placeholder="SUPPRIMER"
                  className="border-red-200 focus-visible:ring-red-200 max-w-[240px]"
                />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm"
                    onClick={() => { setShowDeleteConfirm(false); setDeleteText(""); }}>
                    Annuler
                  </Button>
                  <Button size="sm" className="bg-red-600 hover:bg-red-700 gap-1.5"
                    disabled={deleteText !== "SUPPRIMER" || deleting}
                    onClick={handleDeleteAccount}>
                    {deleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    Supprimer définitivement
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </>
  );
}
