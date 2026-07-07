"use client";
import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser, useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { Settings } from "@/lib/store";
import { getCountry } from "@/lib/countries";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { GATEWAY_META, type GatewayType } from "@/lib/payment-gateways";
import { SUPPORT_EMAIL } from "@/lib/constants";
import {
  Save, Upload, X, Building2, Moon, Layers, CreditCard, ExternalLink, Loader2, AlertTriangle,
  Palette, Wallet, Mail, Car, KeyRound, Package, CheckCircle2, ChevronDown, ShieldAlert, Plug,
  User, Phone, Camera, AlertCircle, ChevronRight, Trash2, Lock, LogOut, Eye, EyeOff,
  Copy, Check, Link2, Ruler, MapPinned,
} from "lucide-react";

interface GatewayStatus {
  type: GatewayType;
  actif: boolean;
  sandbox: boolean;
  titre: string;
  values: Record<string, string | boolean>;
}

interface GatewayForm {
  titre: string;
  sandbox: boolean;
  values: Record<string, string>;
}

const TABS = [
  { value: "profil",        label: "Profil",        icon: User },
  { value: "general",       label: "Général",       icon: Building2 },
  { value: "paiements",     label: "Paiements",      icon: Wallet },
  { value: "disponibilite", label: "Disponibilité",  icon: Moon },
  { value: "modules",       label: "Modules",        icon: Layers },
] as const;
type TabValue = typeof TABS[number]["value"];

type AccountStatus = "PENDING" | "ACTIVE" | "SUSPENDED";

const ACCOUNT_STATUS_CONFIG: Record<AccountStatus, { label: string; color: string; bg: string }> = {
  PENDING:   { label: "Vérification en attente", color: "text-amber-700",   bg: "bg-amber-50 border-amber-200" },
  ACTIVE:    { label: "Compte vérifié",           color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
  SUSPENDED: { label: "Compte suspendu",          color: "text-red-700",     bg: "bg-red-50 border-red-200" },
};

const MODULE_INFO = [
  {
    value: "VTC",
    label: "VTC",
    description: "Véhicule avec chauffeur",
    icon: Car,
    advantages: [
      "Réservations avec calcul tarifaire automatique",
      "Suivi GPS en temps réel du chauffeur",
      "Gestion des chauffeurs, forfaits et majorations",
      "Notifications email, SMS et WhatsApp automatiques",
    ],
  },
  {
    value: "LOCATION",
    label: "Location",
    description: "Location de véhicules",
    icon: KeyRound,
    advantages: [
      "Calendrier de disponibilité par véhicule",
      "Gestion des cautions via Stripe",
      "Contrat de location PDF généré automatiquement",
      "Tarifs jour / semaine / mois avec km inclus",
    ],
  },
  {
    value: "DELIVERY",
    label: "Livraison",
    description: "Livraison de colis",
    icon: Package,
    advantages: [
      "Suivi de livraison en temps réel",
      "Preuves de livraison : photos et signature électronique",
      "Gestion multi-livreurs et affectation des commandes",
      "Statuts détaillés (collecte, transit, livré)",
    ],
  },
] as const;

interface StripeConnectStatus {
  connected: boolean;
  charges_enabled?: boolean;
  payouts_enabled?: boolean;
  details_submitted?: boolean;
}

function ParametresPageInner() {
  const { data, saveSettings, refresh } = useStore();
  const { user, isLoaded: userLoaded } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState<Settings>(data.settings);
  const [dirty, setDirty] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [connectStatus, setConnectStatus] = useState<StripeConnectStatus | null>(null);
  const [connectActionLoading, setConnectActionLoading] = useState(false);

  // ── Lien de réservation (raccourci) ──
  const [origin, setOrigin] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);
  useEffect(() => { setOrigin(window.location.origin); }, []);
  const reservationLink = data.tenant?.widget_token ? `${origin}/reserve/${data.tenant.widget_token}` : "";
  async function copyReservationLink() {
    try {
      await navigator.clipboard.writeText(reservationLink);
      setLinkCopied(true);
      toast.success("Lien copié !");
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      toast.error("Impossible de copier — sélectionnez manuellement.");
    }
  }

  // ── Profil ──
  const [profileFirstName, setProfileFirstName] = useState("");
  const [profileNom, setProfileNom] = useState("");
  const [profileTelephone, setProfileTelephone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileDirty, setProfileDirty] = useState(false);
  const profileAvatarRef = useRef<HTMLInputElement>(null);
  const [profileAvatarUploading, setProfileAvatarUploading] = useState(false);
  const [accountStatus, setAccountStatus] = useState<AccountStatus>("PENDING");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  // ── Vérification email + Sécurité ──
  const emailAddress  = user?.primaryEmailAddress?.emailAddress ?? "";
  const emailVerified = user?.primaryEmailAddress?.verification?.status === "verified";
  const [emailStep, setEmailStep]     = useState<"idle" | "sent">("idle");
  const [emailCode, setEmailCode]     = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailStepOpen, setEmailStepOpen] = useState(!emailVerified);

  const [showPasswordForm, setShowPasswordForm]   = useState(false);
  const [currentPassword, setCurrentPassword]     = useState("");
  const [newPassword, setNewPassword]             = useState("");
  const [confirmPassword, setConfirmPassword]     = useState("");
  const [showCurrent, setShowCurrent]             = useState(false);
  const [showNew, setShowNew]                     = useState(false);
  const [changingPassword, setChangingPassword]   = useState(false);
  const [signingOut, setSigningOut]               = useState(false);

  const [gateways, setGateways] = useState<GatewayStatus[]>([]);
  const [expandedGateway, setExpandedGateway] = useState<string | null>(null);
  const [gatewayForms, setGatewayForms] = useState<Record<string, GatewayForm>>({});
  const [gatewaySaving, setGatewaySaving] = useState<string | null>(null);

  const tabParam = searchParams.get("tab");
  const activeTab: TabValue = TABS.some(t => t.value === tabParam) ? (tabParam as TabValue) : "general";

  function handleTabChange(value: string) {
    router.replace(`/dashboard/parametres?tab=${value}`, { scroll: false });
  }

  useEffect(() => {
    setForm(data.settings);
  }, [data.settings]);

  useEffect(() => {
    if (!userLoaded || !user) return;
    setProfileFirstName(user.firstName ?? "");
    setProfileNom(data.tenant.nom);
    (async () => {
      // Si l'email vient d'être vérifié, on (ré)active le compte avant de lire son statut
      // pour éviter d'afficher un badge "en attente" périmé (idempotent côté serveur).
      const emailVerified = user.primaryEmailAddress?.verification?.status === "verified";
      if (emailVerified) {
        await fetch("/api/me/activate", { method: "POST" }).catch(() => {});
      }
      const { tenant: t } = await fetch("/api/me").then(r => r.json());
      if (t?.telephone) setProfileTelephone(t.telephone);
      if (t?.statut)    setAccountStatus(t.statut as AccountStatus);
    })();
  }, [userLoaded, user, data.tenant.nom]);

  async function handleProfileAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("Image trop volumineuse (max 10 Mo)"); return; }
    setProfileAvatarUploading(true);
    try {
      await user?.setProfileImage({ file });
      toast.success("Photo de profil mise à jour");
    } catch {
      toast.error("Erreur lors du changement de photo");
    } finally {
      setProfileAvatarUploading(false);
      if (profileAvatarRef.current) profileAvatarRef.current.value = "";
    }
  }

  async function sendEmailCode() {
    setEmailLoading(true);
    try {
      await user?.primaryEmailAddress?.prepareVerification({ strategy: "email_code" });
      setEmailStep("sent");
      toast.success("Code envoyé à " + emailAddress);
    } catch { toast.error("Erreur d'envoi du code"); }
    finally { setEmailLoading(false); }
  }

  async function verifyEmailCode() {
    if (emailCode.length < 6) return;
    setEmailLoading(true);
    try {
      const result = await user?.primaryEmailAddress?.attemptVerification({ code: emailCode });
      if (result?.verification.status === "verified") {
        toast.success("Email vérifié !");
        setEmailStep("idle");
        setEmailStepOpen(false);
        await fetch("/api/me/activate", { method: "POST" }).catch(() => {});
        setAccountStatus("ACTIVE");
      } else { toast.error("Code incorrect ou expiré"); }
    } catch { toast.error("Erreur de vérification"); }
    finally { setEmailLoading(false); }
  }

  async function handlePasswordChange() {
    if (newPassword !== confirmPassword) { toast.error("Les mots de passe ne correspondent pas"); return; }
    if (newPassword.length < 8) { toast.error("Le mot de passe doit contenir au moins 8 caractères"); return; }
    setChangingPassword(true);
    try {
      await user?.updatePassword({ currentPassword, newPassword, signOutOfOtherSessions: false });
      toast.success("Mot de passe modifié avec succès");
      setShowPasswordForm(false);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (err: unknown) {
      const msg = (err as { errors?: Array<{ message: string }> })?.errors?.[0]?.message;
      toast.error(msg ?? "Mot de passe actuel incorrect");
    } finally { setChangingPassword(false); }
  }

  async function handleSignOutAll() {
    setSigningOut(true);
    try { await signOut(); router.push("/sign-in"); }
    catch { toast.error("Erreur lors de la déconnexion"); setSigningOut(false); }
  }

  const passwordValid = currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  async function saveProfile() {
    setProfileSaving(true);
    try {
      await user?.update({ firstName: profileFirstName });
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nom: profileNom, telephone: profileTelephone }),
      });
      if (!res.ok) throw new Error();
      await refresh();
      setProfileDirty(false);
      toast.success("Profil enregistré");
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      await user?.delete();
      router.push("/");
    } catch {
      toast.error("Erreur lors de la suppression du compte");
      setDeletingAccount(false);
    }
  }

  const fetchConnectStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/stripe/connect/status");
      if (!res.ok) return;
      setConnectStatus(await res.json());
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchConnectStatus();
  }, [fetchConnectStatus]);

  useEffect(() => {
    const flag = searchParams.get("stripe_connect");
    if (!flag) return;
    if (flag === "return") {
      toast.success("Configuration Stripe mise à jour");
    } else if (flag === "refresh") {
      toast.info("Le lien Stripe a expiré, veuillez réessayer");
    }
    fetchConnectStatus();
    router.replace("/dashboard/parametres?tab=paiements");
  }, [searchParams, fetchConnectStatus, router]);

  const fetchGateways = useCallback(async () => {
    try {
      const res = await fetch("/api/payment-gateways");
      if (!res.ok) return;
      setGateways(await res.json());
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchGateways();
  }, [fetchGateways]);

  function gatewayForm(type: GatewayType): GatewayForm {
    const status = gateways.find(g => g.type === type);
    return gatewayForms[type] ?? { titre: status?.titre ?? "", sandbox: status?.sandbox ?? true, values: {} };
  }

  function setGatewayTitre(type: GatewayType, titre: string) {
    setGatewayForms(prev => ({ ...prev, [type]: { ...gatewayForm(type), titre } }));
  }

  function setGatewaySandbox(type: GatewayType, sandbox: boolean) {
    setGatewayForms(prev => ({ ...prev, [type]: { ...gatewayForm(type), sandbox } }));
  }

  function setGatewayValue(type: GatewayType, key: string, value: string) {
    const f = gatewayForm(type);
    setGatewayForms(prev => ({ ...prev, [type]: { ...f, values: { ...f.values, [key]: value } } }));
  }

  function upsertGatewayState(json: GatewayStatus) {
    setGateways(prev => prev.some(g => g.type === json.type)
      ? prev.map(g => g.type === json.type ? json : g)
      : [...prev, json]);
  }

  async function toggleGateway(type: GatewayType, actif: boolean) {
    try {
      const res = await fetch(`/api/payment-gateways/${type}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actif }),
      });
      if (!res.ok) throw new Error();
      upsertGatewayState(await res.json());
      toast.success(actif ? "Passerelle activée" : "Passerelle désactivée");
    } catch {
      toast.error("Erreur lors de la mise à jour");
    }
  }

  async function saveGatewayKeys(type: GatewayType) {
    setGatewaySaving(type);
    try {
      const f = gatewayForm(type);
      const res = await fetch(`/api/payment-gateways/${type}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titre:   f.titre,
          sandbox: f.sandbox,
          values:  f.values,
        }),
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      upsertGatewayState(json);
      setGatewayForms(prev => ({ ...prev, [type]: { titre: json.titre, sandbox: json.sandbox, values: {} } }));
      toast.success("Identifiants enregistrés");
    } catch {
      toast.error("Erreur lors de l'enregistrement");
    } finally {
      setGatewaySaving(null);
    }
  }

  async function handleConnectStripe() {
    setConnectActionLoading(true);
    try {
      const res = await fetch("/api/stripe/connect", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur Stripe");
      window.location.href = json.url;
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erreur lors de la connexion à Stripe");
      setConnectActionLoading(false);
    }
  }

  async function handleOpenStripeDashboard() {
    setConnectActionLoading(true);
    try {
      const res = await fetch("/api/stripe/connect/login-link", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur Stripe");
      window.open(json.url, "_blank", "noopener,noreferrer");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erreur");
    } finally {
      setConnectActionLoading(false);
    }
  }

  async function handleLogoUpload(file: File) {
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/settings/upload-logo", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur upload");
      set("logo_url", json.url);
      toast.success("Logo uploadé avec succès");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Erreur upload logo");
    } finally {
      setLogoUploading(false);
    }
  }

  function set<K extends keyof Settings>(field: K, value: Settings[K]) {
    setForm(prev => ({ ...prev, [field]: value }));
    setDirty(true);
  }

  function submit() {
    saveSettings(form);
    setDirty(false);
    toast.success("Paramètres enregistrés");
  }

  const currentCountry = getCountry(form.pays || "CI");

  return (
    <>
      <DashboardHeader title="Paramètres" subtitle="Configurez votre module de réservation" />
      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-6">

          <Tabs value={activeTab} onValueChange={handleTabChange}>
            <TabsList className="w-full sm:w-auto overflow-x-auto">
              {TABS.map(({ value, label, icon: Icon }) => (
                <TabsTrigger key={value} value={value} className="gap-1.5">
                  <Icon size={14} />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* ── Profil ── */}
            <TabsContent value="profil" className="space-y-6 mt-6 max-w-3xl">
              <Card className="border-0 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                    <div className="relative flex-shrink-0">
                      <input
                        ref={profileAvatarRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        hidden
                        onChange={handleProfileAvatarChange}
                      />
                      {user?.imageUrl ? (
                        <img src={user.imageUrl} alt="avatar" className="w-20 h-20 rounded-2xl object-cover" />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-blue-600 flex items-center justify-center text-white text-2xl font-bold">
                          {([profileFirstName, profileNom].filter(Boolean).join(" ") || "Opérateur")
                            .split(/\s+/).map(w => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "OP"}
                        </div>
                      )}
                      <button
                        onClick={() => profileAvatarRef.current?.click()}
                        disabled={profileAvatarUploading}
                        className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border-2 border-border shadow-sm flex items-center justify-center hover:bg-muted/50 transition-colors disabled:opacity-50"
                      >
                        {profileAvatarUploading
                          ? <Loader2 size={11} className="animate-spin text-muted-foreground" />
                          : <Camera size={12} className="text-muted-foreground" />
                        }
                      </button>
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <h2 className="text-lg font-bold">
                        {[profileFirstName, profileNom].filter(Boolean).join(" ") || "Opérateur"}
                      </h2>
                      {user?.primaryEmailAddress?.emailAddress && (
                        <p className="text-sm text-muted-foreground">{user.primaryEmailAddress.emailAddress}</p>
                      )}
                      <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-2">
                        <Link href="/dashboard/abonnement">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100 font-medium cursor-pointer hover:bg-violet-100 transition-colors flex items-center gap-1">
                            Plan {data.tenant.plan} <ChevronRight size={10} />
                          </span>
                        </Link>
                      </div>
                    </div>

                    <div className={cn("flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium flex-shrink-0", ACCOUNT_STATUS_CONFIG[accountStatus].bg, ACCOUNT_STATUS_CONFIG[accountStatus].color)}>
                      <AlertCircle size={13} />
                      {ACCOUNT_STATUS_CONFIG[accountStatus].label}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* ── Vérification email ── */}
              <Card className="border-0 shadow-sm overflow-hidden">
                <button
                  className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                  onClick={() => setEmailStepOpen(v => !v)}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
                      emailVerified ? "bg-emerald-100" : "bg-blue-50")}>
                      <Mail size={16} className={emailVerified ? "text-emerald-600" : "text-blue-600"} />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold">Vérification email</p>
                      <p className={cn("text-xs", emailVerified ? "text-emerald-600 font-medium" : "text-muted-foreground")}>
                        {emailVerified ? `✓ ${emailAddress}` : emailAddress || "Chargement…"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {emailVerified
                      ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs gap-1"><CheckCircle2 size={11} />Vérifiée</Badge>
                      : <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs">En attente</Badge>
                    }
                    <ChevronDown size={14} className={cn("text-muted-foreground transition-transform", emailStepOpen && "rotate-180")} />
                  </div>
                </button>

                {emailStepOpen && !emailVerified && (
                  <CardContent className="pt-0 pb-4 space-y-3 border-t border-border">
                    <p className="text-sm text-muted-foreground pt-2">
                      Nous allons envoyer un code de vérification à <strong>{emailAddress}</strong>.
                    </p>
                    {emailStep === "idle" ? (
                      <Button className="gap-2 bg-blue-600 hover:bg-blue-700" onClick={sendEmailCode} disabled={emailLoading}>
                        {emailLoading ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                        Envoyer le code de vérification
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Input
                            value={emailCode}
                            onChange={e => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="Code à 6 chiffres"
                            className="h-10 text-base font-mono tracking-widest max-w-[200px]"
                            maxLength={6}
                          />
                          <Button onClick={verifyEmailCode} disabled={emailCode.length < 6 || emailLoading}
                            className="bg-blue-600 hover:bg-blue-700">
                            {emailLoading ? <Loader2 size={14} className="animate-spin" /> : "Vérifier"}
                          </Button>
                        </div>
                        <button onClick={() => { setEmailStep("idle"); setEmailCode(""); }}
                          className="text-xs text-muted-foreground hover:text-foreground">
                          Renvoyer un code
                        </button>
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>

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
                        value={profileFirstName}
                        onChange={e => { setProfileFirstName(e.target.value); setProfileDirty(true); }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Nom</Label>
                      <Input
                        placeholder="Bamba"
                        value={profileNom}
                        onChange={e => { setProfileNom(e.target.value); setProfileDirty(true); }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5"><Phone size={12} /> Téléphone</Label>
                    <Input
                      placeholder="+225 07 00 00 00 00"
                      value={profileTelephone}
                      onChange={e => { setProfileTelephone(e.target.value); setProfileDirty(true); }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {profileDirty && <p className="text-xs text-amber-600 font-medium">● Modifications non enregistrées</p>}
                    <Button
                      className={cn("gap-2 bg-blue-600 hover:bg-blue-700 ml-auto", !profileDirty && "opacity-60")}
                      onClick={saveProfile}
                      disabled={!profileDirty || profileSaving}
                    >
                      {profileSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                      Enregistrer
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* ── Sécurité ── */}
              <Card className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Lock size={16} className="text-blue-600" /> Sécurité
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">

                  {/* Mot de passe */}
                  <div className="border border-border rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                          <Lock size={15} className="text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">Mot de passe</p>
                          <p className="text-xs text-muted-foreground">
                            {showPasswordForm ? "Saisissez votre mot de passe actuel pour modifier" : "••••••••••••"}
                          </p>
                        </div>
                      </div>
                      <Button size="sm" variant="outline"
                        onClick={() => {
                          setShowPasswordForm(v => !v);
                          setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
                        }}>
                        {showPasswordForm ? <X size={13} /> : "Modifier"}
                      </Button>
                    </div>

                    {showPasswordForm && (
                      <div className="px-4 pb-4 space-y-3 border-t border-border pt-4">
                        <div className="space-y-1.5">
                          <Label>Mot de passe actuel</Label>
                          <div className="relative">
                            <Input type={showCurrent ? "text" : "password"} value={currentPassword}
                              onChange={e => setCurrentPassword(e.target.value)}
                              placeholder="••••••••" className="pr-9" />
                            <button type="button" onClick={() => setShowCurrent(v => !v)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                              {showCurrent ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Nouveau mot de passe</Label>
                          <div className="relative">
                            <Input type={showNew ? "text" : "password"} value={newPassword}
                              onChange={e => setNewPassword(e.target.value)}
                              placeholder="Minimum 8 caractères" className="pr-9" />
                            <button type="button" onClick={() => setShowNew(v => !v)}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                              {showNew ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Confirmer le nouveau mot de passe</Label>
                          <Input type="password" value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className={cn(confirmPassword && confirmPassword !== newPassword && "border-red-300 focus-visible:ring-red-200")} />
                          {confirmPassword && confirmPassword !== newPassword && (
                            <p className="text-xs text-red-500">Les mots de passe ne correspondent pas</p>
                          )}
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                          <Button variant="outline" size="sm" onClick={() => setShowPasswordForm(false)}>Annuler</Button>
                          <Button size="sm" className="bg-blue-600 hover:bg-blue-700"
                            disabled={!passwordValid || changingPassword} onClick={handlePasswordChange}>
                            {changingPassword ? <Loader2 size={13} className="animate-spin" /> : "Modifier le mot de passe"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sessions */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                        <CreditCard size={15} className="text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Sessions actives</p>
                        <p className="text-xs text-muted-foreground">Déconnecte toutes les sessions ouvertes</p>
                      </div>
                    </div>
                    <Button size="sm" variant="outline"
                      className="text-red-500 border-red-200 hover:bg-red-50 flex-shrink-0 gap-1.5"
                      onClick={handleSignOutAll} disabled={signingOut}>
                      {signingOut ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />}
                      Déconnecter tout
                    </Button>
                  </div>

                </CardContent>
              </Card>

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
                          disabled={deleteText !== "SUPPRIMER" || deletingAccount}
                          onClick={handleDeleteAccount}>
                          {deletingAccount ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                          Supprimer définitivement
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Général ── */}
            <TabsContent value="general" className="space-y-6 mt-6">
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Building2 size={16} className="text-blue-600" />
                    Identité de l&apos;organisation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col sm:flex-row gap-6 items-start">

                    {/* Logo upload */}
                    <div className="flex flex-col items-center gap-3 flex-shrink-0">
                      <div
                        className="w-24 h-24 rounded-2xl border-2 border-dashed border-border bg-muted/30 flex items-center justify-center overflow-hidden cursor-pointer hover:border-blue-400 transition-colors relative"
                        onClick={() => logoInputRef.current?.click()}
                      >
                        {form.logo_url ? (
                          <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain p-1" />
                        ) : (
                          <div className="flex flex-col items-center gap-1 text-muted-foreground">
                            <Upload size={20} />
                            <span className="text-[10px] text-center leading-tight">Ajouter<br/>un logo</span>
                          </div>
                        )}
                        {logoUploading && (
                          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
                            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7 px-2"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={logoUploading}
                        >
                          <Upload size={11} className="mr-1" />
                          {form.logo_url ? "Changer" : "Uploader"}
                        </Button>
                        {form.logo_url && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs h-7 px-2 text-red-500 hover:text-red-600"
                            onClick={() => set("logo_url", "")}
                          >
                            <X size={11} />
                          </Button>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground text-center">PNG, JPG, SVG<br/>max 5 Mo</p>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) handleLogoUpload(file);
                          e.target.value = "";
                        }}
                      />
                    </div>

                    {/* Nom organisation */}
                    <div className="flex-1 space-y-3 w-full">
                      <div className="space-y-1.5">
                        <Label>Nom de l&apos;organisation</Label>
                        <Input
                          placeholder="Ex : Koné Transfers"
                          value={form.nom_organisation}
                          onChange={e => set("nom_organisation", e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                          Ce nom apparaît en haut de votre page de réservation et dans les emails envoyés aux clients.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label>URL de votre site</Label>
                          <Input placeholder="https://mon-site.com" value={form.url_site} onChange={e => set("url_site", e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Titre du formulaire</Label>
                          <Input value={form.titre} onChange={e => set("titre", e.target.value)} />
                        </div>
                      </div>

                      {/* Aperçu mini reserve page */}
                      {(form.nom_organisation || form.logo_url) && (
                        <div className="rounded-xl border border-border p-3 bg-[#0F172A] flex items-center gap-3">
                          {form.logo_url ? (
                            <img src={form.logo_url} alt="Logo" className="h-8 w-auto object-contain flex-shrink-0" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                              {form.nom_organisation.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="text-white text-sm font-bold truncate">{form.nom_organisation}</span>
                          <span className="ml-auto text-[10px] text-white/30 flex-shrink-0">Aperçu lien de réservation</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* ── Lien de réservation (raccourci) ── */}
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Link2 size={16} className="text-blue-600" />
                    Lien de réservation
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {!data.tenant?.widget_token ? (
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                      <Lock size={16} className="flex-shrink-0" />
                      <span>Votre compte n&apos;a pas encore de token. Finalisez la configuration de votre profil.</span>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-muted-foreground">
                        Copiez ce lien pour l&apos;intégrer à votre site ou le partager directement avec vos clients.
                      </p>
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/40 border border-border">
                        <p className="flex-1 text-xs font-mono text-muted-foreground truncate">
                          {reservationLink}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={copyReservationLink}>
                          {linkCopied ? <><Check size={13} /> Copié !</> : <><Copy size={13} /> Copier le lien</>}
                        </Button>
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => window.open(reservationLink, "_blank")}>
                          <ExternalLink size={13} /> Ouvrir
                        </Button>
                        <Link href="/dashboard/widget" className={cn(buttonVariants({ size: "sm", variant: "outline" }), "gap-1.5 ml-auto")}>
                          Voir tous les liens <ChevronRight size={13} />
                        </Link>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <Card className="border-0 shadow-sm">
                  <CardHeader><CardTitle className="text-base">Informations générales</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <Mail size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-800">
                        Ces informations sont gérées par notre équipe pour garantir la cohérence de votre compte.
                        Pour toute modification, contactez le support :{" "}
                        <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold underline underline-offset-2">
                          {SUPPORT_EMAIL}
                        </a>
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-muted-foreground">Pays d&apos;exploitation</Label>
                        <p className="text-sm font-medium px-3 py-2.5 rounded-xl bg-muted/40 border border-border flex items-center gap-2">
                          <span>{currentCountry.flag}</span> {currentCountry.name}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-muted-foreground">Devise</Label>
                        <p className="text-sm font-medium px-3 py-2.5 rounded-xl bg-muted/40 border border-border">{form.devise}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-muted-foreground">Fuseau horaire</Label>
                      <p className="text-sm font-medium px-3 py-2.5 rounded-xl bg-muted/40 border border-border">{form.timezone}</p>
                    </div>

                    <div className="rounded-xl bg-muted/40 border border-border p-3 flex items-center gap-3">
                      <span className="text-2xl leading-none">{currentCountry.flag}</span>
                      <div>
                        <p className="text-xs font-medium text-foreground">Téléphone du compte</p>
                        <p className="text-sm font-mono text-muted-foreground">{data.tenant.telephone || "Non renseigné"}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-0 shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Palette size={16} className="text-blue-600" />
                      Charte graphique
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {([
                        { label: "Couleur principale", field: "couleur_principale" as const },
                        { label: "Couleur boutons", field: "couleur_boutons" as const },
                        { label: "Couleur icônes", field: "couleur_icones" as const },
                      ]).map(({ label, field }) => (
                        <div key={field} className="space-y-1.5">
                          <Label>{label}</Label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={form[field]}
                              onChange={e => set(field, e.target.value)}
                              className="w-10 h-10 rounded-lg border border-border cursor-pointer"
                            />
                            <Input
                              value={form[field]}
                              onChange={e => set(field, e.target.value)}
                              className="flex-1 font-mono text-sm"
                              placeholder="#2563EB"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-border p-4 space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Aperçu</p>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: form.couleur_principale }} />
                        <div className="flex-1 h-9 rounded-lg flex items-center justify-center text-white text-sm font-medium" style={{ backgroundColor: form.couleur_boutons }}>
                          Réserver
                        </div>
                        <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: form.couleur_icones }} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ── Paiements ── */}
            <TabsContent value="paiements" className="space-y-6 mt-6">
              {/* KPI */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 size={18} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Passerelles actives</p>
                      <p className="text-xl font-bold text-emerald-600">
                        {gateways.filter(g => g.actif).length + (connectStatus?.charges_enabled ? 1 : 0)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0">
                      <CreditCard size={18} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Passerelles disponibles</p>
                      <p className="text-xl font-bold text-blue-600">{GATEWAY_META.length + 1}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-5 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center flex-shrink-0">
                      <Plug size={18} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Méthodes de paiement</p>
                      <p className="text-sm font-bold text-violet-600">
                        {[
                          form.paiement_chauffeur && "Chauffeur",
                          (connectStatus?.charges_enabled || gateways.some(g => g.actif)) && "En ligne",
                        ].filter(Boolean).join(", ") || "Aucune"}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-0 shadow-sm">
                <CardHeader><CardTitle className="text-base">Paiements acceptés</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-border">
                    <div>
                      <p className="text-sm font-medium">Paiement au chauffeur</p>
                      <p className="text-xs text-muted-foreground">Espèces ou mobile money directement au chauffeur</p>
                    </div>
                    <Switch checked={form.paiement_chauffeur} onCheckedChange={v => set("paiement_chauffeur", v)} />
                  </div>
                </CardContent>
              </Card>

              {/* Intégrations */}
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CreditCard size={16} className="text-blue-600" />
                    Intégrations
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Connectez vos passerelles de paiement — activez le toggle et renseignez vos identifiants API.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    {/* ── Stripe (flow Connect réel) ── */}
                    <div className="rounded-xl border border-border overflow-hidden">
                      <div
                        role="button"
                        tabIndex={0}
                        className="w-full flex items-center gap-3 p-4 text-left cursor-pointer"
                        onClick={() => setExpandedGateway(p => p === "STRIPE" ? null : "STRIPE")}
                        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setExpandedGateway(p => p === "STRIPE" ? null : "STRIPE"); }}
                      >
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">ST</div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground">Stripe</p>
                          <p className="text-xs text-muted-foreground truncate">Passerelle internationale. Acceptez les cartes Visa, Mastercard et Apple Pay.</p>
                        </div>
                        <Switch checked={!!connectStatus?.charges_enabled} onCheckedChange={() => {}} disabled className="flex-shrink-0" />
                        <ChevronDown size={16} className={cn("text-muted-foreground flex-shrink-0 transition-transform", expandedGateway === "STRIPE" && "rotate-180")} />
                      </div>
                      {expandedGateway === "STRIPE" && (
                        <div className="p-4 pt-0 space-y-3 border-t border-border">
                          {!connectStatus ? (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground pt-3">
                              <Loader2 size={14} className="animate-spin" /> Vérification du statut…
                            </div>
                          ) : !connectStatus.connected ? (
                            <Button onClick={handleConnectStripe} disabled={connectActionLoading} className="mt-3">
                              {connectActionLoading ? <Loader2 size={14} className="mr-2 animate-spin" /> : <CreditCard size={14} className="mr-2" />}
                              Connecter mon compte Stripe
                            </Button>
                          ) : connectStatus.charges_enabled ? (
                            <div className="flex items-center justify-between flex-wrap gap-3 pt-3">
                              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-100 gap-1.5">
                                <CheckCircle2 size={12} /> Compte connecté et actif
                              </Badge>
                              <Button variant="outline" size="sm" onClick={handleOpenStripeDashboard} disabled={connectActionLoading}>
                                {connectActionLoading ? <Loader2 size={14} className="mr-2 animate-spin" /> : <ExternalLink size={14} className="mr-2" />}
                                Ouvrir mon dashboard Stripe
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-3 pt-3">
                              <Badge className="bg-amber-50 text-amber-700 border border-amber-100 gap-1.5">
                                <AlertTriangle size={12} /> Configuration incomplète
                              </Badge>
                              <p className="text-xs text-muted-foreground">
                                Stripe a besoin d&apos;informations supplémentaires avant d&apos;activer les paiements.
                              </p>
                              <Button onClick={handleConnectStripe} disabled={connectActionLoading}>
                                {connectActionLoading ? <Loader2 size={14} className="mr-2 animate-spin" /> : <CreditCard size={14} className="mr-2" />}
                                Finaliser la configuration
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* ── Paystack / Afribapay / PayTech (identifiants propres à chaque passerelle) ── */}
                    {GATEWAY_META.map(({ type, label, initials, color, description, defaultTitre, fields }) => {
                      const status = gateways.find(g => g.type === type);
                      const f = gatewayForm(type);
                      const isOpen = expandedGateway === type;
                      return (
                        <div key={type} className="rounded-xl border border-border overflow-hidden">
                          <div
                            role="button"
                            tabIndex={0}
                            className="w-full flex items-center gap-3 p-4 text-left cursor-pointer"
                            onClick={() => setExpandedGateway(p => p === type ? null : type)}
                            onKeyDown={e => { if (e.key === "Enter" || e.key === " ") setExpandedGateway(p => p === type ? null : type); }}
                          >
                            <div className={cn("w-10 h-10 rounded-xl text-white flex items-center justify-center font-bold text-xs flex-shrink-0", color)}>{initials}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-foreground">{status?.titre || label}</p>
                              <p className="text-xs text-muted-foreground truncate">{description}</p>
                            </div>
                            <Switch
                              checked={status?.actif ?? false}
                              onCheckedChange={v => toggleGateway(type, v)}
                              onClick={e => e.stopPropagation()}
                              className="flex-shrink-0"
                            />
                            <ChevronDown size={16} className={cn("text-muted-foreground flex-shrink-0 transition-transform", isOpen && "rotate-180")} />
                          </div>
                          {isOpen && (
                            <div className="p-4 pt-3 space-y-3 border-t border-border">
                              <div className="space-y-1.5">
                                <Label className="text-xs">Titre</Label>
                                <Input
                                  value={f.titre}
                                  onChange={e => setGatewayTitre(type, e.target.value)}
                                  placeholder={status?.titre || defaultTitre}
                                  className="text-xs"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <Switch checked={f.sandbox} onCheckedChange={v => setGatewaySandbox(type, v)} />
                                <span className="text-xs text-muted-foreground">Mode Sandbox</span>
                              </div>

                              {fields.map(fieldDef => {
                                const currentValue = status?.values[fieldDef.key];
                                const alreadySet = fieldDef.type === "password" && currentValue === true;
                                return (
                                  <div key={fieldDef.key} className="space-y-1.5">
                                    <Label className="text-xs">{fieldDef.label}</Label>
                                    <Input
                                      type={fieldDef.type}
                                      value={f.values[fieldDef.key] ?? ""}
                                      onChange={e => setGatewayValue(type, fieldDef.key, e.target.value)}
                                      placeholder={
                                        fieldDef.type === "password"
                                          ? (alreadySet ? "•••••••••••••• (déjà enregistrée)" : fieldDef.placeholder)
                                          : ((typeof currentValue === "string" && currentValue) || fieldDef.placeholder)
                                      }
                                      className="font-mono text-xs"
                                    />
                                  </div>
                                );
                              })}

                              <div className="flex items-center justify-end pt-1">
                                <Button size="sm" onClick={() => saveGatewayKeys(type)} disabled={gatewaySaving === type} className="gap-1.5">
                                  {gatewaySaving === type && <Loader2 size={12} className="animate-spin" />}
                                  Enregistrer les modifications
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
                <ShieldAlert size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">Sécurité des clés API</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Les clés secrètes sont stockées de façon chiffrée. Ne partagez jamais vos clés de production. Utilisez des clés de test (sandbox) pendant le développement.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* ── Disponibilité ── */}
            <TabsContent value="disponibilite" className="space-y-6 mt-6">
              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Moon size={16} className="text-blue-600" />
                    Mode vacances
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-border">
                    <div>
                      <p className="text-sm font-medium">Activer le mode vacances</p>
                      <p className="text-xs text-muted-foreground">
                        Suspend temporairement la prise de réservations sur votre widget
                      </p>
                    </div>
                    <Switch
                      checked={form.mode_vacances}
                      onCheckedChange={v => set("mode_vacances", v)}
                    />
                  </div>
                  {form.mode_vacances && (
                    <div className="space-y-1.5">
                      <Label>Message affiché aux clients</Label>
                      <Textarea
                        placeholder="Ex : Nous sommes en congés jusqu'au 15 janvier. Réservations reprises le 16."
                        value={form.msg_mode_vacances}
                        onChange={e => set("msg_mode_vacances", e.target.value)}
                        rows={3}
                        className="resize-none"
                      />
                    </div>
                  )}
                  {form.mode_vacances && (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200">
                      <Moon size={14} className="text-amber-600 flex-shrink-0" />
                      <p className="text-xs text-amber-800">
                        Le widget affiche votre message et bloque les nouvelles réservations.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Ruler size={16} className="text-blue-600" />
                    Distance des trajets
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    Refusez automatiquement les réservations trop courtes ou trop longues.
                    Laissez vide pour ne pas limiter.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Distance minimum (km)</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="Aucun minimum"
                        value={form.distance_min_km ?? ""}
                        onChange={e => set("distance_min_km", e.target.value === "" ? null : Math.max(0, parseFloat(e.target.value) || 0))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Distance maximum (km)</Label>
                      <Input
                        type="number"
                        min={0}
                        placeholder="Aucun maximum"
                        value={form.distance_max_km ?? ""}
                        onChange={e => set("distance_max_km", e.target.value === "" ? null : Math.max(0, parseFloat(e.target.value) || 0))}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPinned size={16} className="text-blue-600" />
                    Frais d&apos;approche
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-xs text-muted-foreground">
                    Facturez un supplément par km lorsque le point de prise en charge est loin de votre
                    zone habituelle (ex. hors ville).
                  </p>
                  <div className="flex items-center justify-between p-4 rounded-xl border border-border">
                    <div>
                      <p className="text-sm font-medium">Activer les frais d&apos;approche</p>
                      <p className="text-xs text-muted-foreground">
                        Calculés automatiquement dans le tarif du widget
                      </p>
                    </div>
                    <Switch
                      checked={form.frais_approche?.actif ?? false}
                      onCheckedChange={v => set("frais_approche", {
                        actif: v,
                        ville: form.frais_approche?.ville ?? "",
                        lat: form.frais_approche?.lat ?? null,
                        lng: form.frais_approche?.lng ?? null,
                        prix_km: form.frais_approche?.prix_km ?? 0,
                        distance_min: form.frais_approche?.distance_min ?? 0,
                      })}
                    />
                  </div>
                  {form.frais_approche?.actif && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Ville / zone de référence</Label>
                        <Input
                          placeholder="ex. Abidjan"
                          value={form.frais_approche.ville}
                          onChange={e => set("frais_approche", { ...form.frais_approche!, ville: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Latitude</Label>
                        <Input
                          type="number"
                          step="0.000001"
                          placeholder="5.359951"
                          value={form.frais_approche.lat ?? ""}
                          onChange={e => set("frais_approche", { ...form.frais_approche!, lat: e.target.value === "" ? null : parseFloat(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Longitude</Label>
                        <Input
                          type="number"
                          step="0.000001"
                          placeholder="-4.008256"
                          value={form.frais_approche.lng ?? ""}
                          onChange={e => set("frais_approche", { ...form.frais_approche!, lng: e.target.value === "" ? null : parseFloat(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Distance incluse (km)</Label>
                        <Input
                          type="number"
                          min={0}
                          value={form.frais_approche.distance_min}
                          onChange={e => set("frais_approche", { ...form.frais_approche!, distance_min: Math.max(0, parseFloat(e.target.value) || 0) })}
                        />
                        <p className="text-[11px] text-muted-foreground">Aucun frais en dessous de cette distance</p>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Prix / km au-delà ({form.devise})</Label>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={form.frais_approche.prix_km}
                          onChange={e => set("frais_approche", { ...form.frais_approche!, prix_km: Math.max(0, parseFloat(e.target.value) || 0) })}
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground sm:col-span-2">
                        Astuce : trouvez les coordonnées de votre ville sur{" "}
                        <a href="https://www.latlong.net/" target="_blank" rel="noreferrer" className="underline text-blue-600">
                          latlong.net
                        </a>.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Modules ── */}
            <TabsContent value="modules" className="space-y-6 mt-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {MODULE_INFO.map(({ value, label, description, icon: Icon, advantages }) => {
                  const isActive = data.tenant.mode.includes(value);
                  return (
                    <Card key={value} className={`border-0 shadow-sm ${isActive ? "ring-2 ring-blue-500/40" : "opacity-90"}`}>
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isActive ? "bg-blue-50 text-blue-600" : "bg-muted text-muted-foreground"}`}>
                              <Icon size={16} />
                            </div>
                            <div>
                              <CardTitle className="text-base">{label}</CardTitle>
                              <p className="text-xs text-muted-foreground">{description}</p>
                            </div>
                          </div>
                          {isActive ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-100 gap-1 flex-shrink-0">
                              <CheckCircle2 size={11} /> Actif
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground flex-shrink-0">Inactif</Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <ul className="space-y-2">
                          {advantages.map(a => (
                            <li key={a} className="flex items-start gap-2 text-xs text-muted-foreground">
                              <CheckCircle2 size={13} className="text-blue-500 flex-shrink-0 mt-0.5" />
                              {a}
                            </li>
                          ))}
                        </ul>
                        {!isActive && (
                          <a
                            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Activation module ${label}`)}`}
                            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full gap-2")}
                          >
                            <Mail size={13} />
                            Contacter le support pour l&apos;activer
                          </a>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Un nouveau module est activé à distance par notre équipe après règlement effectué en dehors de la plateforme — contactez le support pour en discuter.
              </p>
            </TabsContent>
          </Tabs>

          {/* ── Bouton enregistrer (persistant sur tous les onglets sauf Profil, qui a son propre save) ── */}
          {activeTab !== "profil" && (
            <div className="sticky bottom-0 z-10 flex items-center justify-between border-t border-border bg-background/95 backdrop-blur-sm py-3 -mx-1 px-1">
              {dirty ? <p className="text-xs text-amber-600">Modifications non enregistrées</p> : <span />}
              <Button className="gap-2 bg-blue-600 hover:bg-blue-700 ml-auto" onClick={submit}>
                <Save size={14} /> Enregistrer les paramètres
              </Button>
            </div>
          )}

        </div>
      </div>
    </>
  );
}

export default function ParametresPage() {
  return (
    <Suspense fallback={null}>
      <ParametresPageInner />
    </Suspense>
  );
}
