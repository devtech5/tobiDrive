"use client";

import { useState, useEffect, useRef } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Upload, CheckCircle2, Clock, XCircle, AlertCircle,
  FileText, Loader2, Shield, CreditCard, Globe, BookOpen,
  ArrowLeft, Car, Mail, Phone, ChevronDown,
  Lock, Smartphone, LogOut, Eye, EyeOff, X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

type IdDocType = "cni" | "consulaire" | "passeport" | "permis";
type StepStatus = "done" | "active" | "pending";

interface KycDoc {
  id: string; type: string; url: string;
  statut: "PENDING" | "APPROVED" | "REJECTED";
  admin_note: string | null; created_at: string;
}

// ─── Config ───────────────────────────────────────────────────────────────────

const ID_DOC_OPTIONS: {
  id: IdDocType; label: string; sublabel: string; icon: React.ElementType;
  docs: { type: string; label: string; desc: string }[];
}[] = [
  {
    id: "cni", label: "Carte nationale d'identité", sublabel: "CNI", icon: CreditCard,
    docs: [
      { type: "cni_recto",  label: "CNI — Face avant",  desc: "Photo nette de la face recto de votre CNI" },
      { type: "cni_verso",  label: "CNI — Face arrière", desc: "Photo nette de la face verso de votre CNI" },
      { type: "cni_selfie", label: "Selfie avec CNI",    desc: "Photo de vous en tenant votre CNI visible à côté de votre visage" },
    ],
  },
  {
    id: "consulaire", label: "Carte consulaire", sublabel: "Carte consulaire", icon: Globe,
    docs: [
      { type: "consul_recto",  label: "Carte consulaire — Face avant",  desc: "Photo nette de la face recto" },
      { type: "consul_verso",  label: "Carte consulaire — Face arrière", desc: "Photo nette de la face verso" },
      { type: "consul_selfie", label: "Selfie avec carte consulaire",    desc: "Visage et carte visibles" },
    ],
  },
  {
    id: "passeport", label: "Passeport biométrique", sublabel: "Passeport", icon: BookOpen,
    docs: [
      { type: "passport_page",   label: "Page d'identité",       desc: "Double page avec photo et informations" },
      { type: "passport_selfie", label: "Selfie avec passeport", desc: "Passeport ouvert à la page d'identité" },
    ],
  },
  {
    id: "permis", label: "Permis de conduire", sublabel: "Permis de conduire", icon: Car,
    docs: [
      { type: "permis_recto",  label: "Permis — Face avant",  desc: "Photo nette face recto" },
      { type: "permis_verso",  label: "Permis — Face arrière", desc: "Photo nette face verso" },
      { type: "permis_selfie", label: "Selfie avec permis",    desc: "Visage et permis visibles" },
    ],
  },
];

const DOC_STATUS: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  PENDING:  { label: "En attente",  icon: Clock,        color: "text-amber-600 bg-amber-50 border-amber-200" },
  APPROVED: { label: "Approuvé",    icon: CheckCircle2, color: "text-green-600 bg-green-50 border-green-200" },
  REJECTED: { label: "Rejeté",      icon: XCircle,      color: "text-red-600 bg-red-50 border-red-200" },
};

// ─── Composants ───────────────────────────────────────────────────────────────

function StepIndicator({ n, status, label, sublabel }: { n: number; status: StepStatus; label: string; sublabel: string }) {
  return (
    <div className="flex items-center gap-3 flex-shrink-0">
      <div className={cn(
        "w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 flex-shrink-0 transition-all",
        status === "done"   && "bg-emerald-500 border-emerald-500 text-white",
        status === "active" && "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-200",
        status === "pending"&& "bg-background border-border text-muted-foreground",
      )}>
        {status === "done" ? <CheckCircle2 size={16} /> : n}
      </div>
      <div className="hidden sm:block">
        <p className={cn("text-sm font-semibold", status === "active" ? "text-foreground" : "text-muted-foreground")}>{label}</p>
        <p className="text-xs text-muted-foreground">{sublabel}</p>
      </div>
    </div>
  );
}

function DocUploadCard({
  docType, label, desc, existingDoc, onUploaded,
}: {
  docType: string; label: string; desc: string;
  existingDoc: KycDoc | undefined;
  onUploaded: (doc: KycDoc) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      // Upload via API route (service role key côté serveur, bypass RLS)
      const form = new FormData();
      form.append("file", file);
      form.append("type", docType);
      const upRes = await fetch("/api/kyc/upload", { method: "POST", body: form });
      const upData = await upRes.json();
      if (!upRes.ok) {
        toast.error(upData.error ?? "Erreur d'envoi du fichier");
        return;
      }

      // Enregistre l'URL en base
      const res = await fetch("/api/kyc", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: docType, url: upData.url }),
      });
      if (!res.ok) throw new Error("Erreur API");
      onUploaded(await res.json());
      toast.success(`${label} soumis avec succès`);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'envoi. Réessayez.");
    } finally {
      setUploading(false);
    }
  }

  const status = existingDoc ? DOC_STATUS[existingDoc.statut] : null;
  const StatusIcon = status?.icon ?? FileText;

  return (
    <div className="border border-border rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-sm">{label}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
        </div>
        {status && (
          <Badge className={`text-xs border flex items-center gap-1 whitespace-nowrap ${status.color} bg-transparent flex-shrink-0`}>
            <StatusIcon size={11} /> {status.label}
          </Badge>
        )}
      </div>
      {existingDoc?.url && (
        <a href={existingDoc.url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-2 text-xs text-blue-600 hover:underline">
          <FileText size={12} /> Voir le document soumis
        </a>
      )}
      {existingDoc?.statut === "REJECTED" && existingDoc.admin_note && (
        <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 rounded-lg p-2">
          <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
          <span><strong>Motif de rejet :</strong> {existingDoc.admin_note}</span>
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/*,.pdf" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
      <Button size="sm" variant={existingDoc ? "outline" : "default"}
        onClick={() => inputRef.current?.click()}
        disabled={uploading || existingDoc?.statut === "APPROVED"} className="gap-2 text-xs">
        {uploading ? <><Loader2 size={12} className="animate-spin" /> Envoi…</> :
         existingDoc?.statut === "APPROVED" ? <><CheckCircle2 size={12} className="text-green-600" /> Approuvé</> :
         existingDoc ? <><Upload size={12} /> Remplacer</> : <><Upload size={12} /> Envoyer</>}
      </Button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function KycPage() {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const router = useRouter();

  // Email verification
  const emailAddress = user?.primaryEmailAddress?.emailAddress ?? "";
  const emailVerified = user?.primaryEmailAddress?.verification.status === "verified";
  const [emailStep, setEmailStep]   = useState<"idle" | "sent">("idle");
  const [emailCode, setEmailCode]   = useState("");
  const [emailLoading, setEmailLoading] = useState(false);

  // Phone verification
  const [telephone, setTelephone]     = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneStep, setPhoneStep]     = useState<"idle" | "sent">("idle");
  const [phoneCode, setPhoneCode]     = useState("");
  const [phoneLoading, setPhoneLoading] = useState(false);

  // Documents
  const [docs, setDocs]             = useState<KycDoc[]>([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [selectedIdType, setSelectedIdType] = useState<IdDocType | null>(null);
  const [openStep, setOpenStep]     = useState<1 | 2 | 3>(emailVerified ? (phoneVerified ? 3 : 2) : 1);

  // Sécurité
  const [showPasswordForm, setShowPasswordForm]   = useState(false);
  const [currentPassword, setCurrentPassword]     = useState("");
  const [newPassword, setNewPassword]             = useState("");
  const [confirmPassword, setConfirmPassword]     = useState("");
  const [showCurrent, setShowCurrent]             = useState(false);
  const [showNew, setShowNew]                     = useState(false);
  const [changingPassword, setChangingPassword]   = useState(false);
  const [signingOut, setSigningOut]               = useState(false);

  useEffect(() => {
    fetch("/api/me").then(r => r.json()).then(({ tenant: t }) => {
      if (t?.telephone) setTelephone(t.telephone);
      if (t?.phone_verified) setPhoneVerified(t.phone_verified);
    });
    fetch("/api/kyc").then(r => r.json()).then(d => {
      if (!Array.isArray(d)) return;
      setDocs(d);
      if (d.some((doc: KycDoc) => doc.type.startsWith("cni_")))       setSelectedIdType("cni");
      else if (d.some((doc: KycDoc) => doc.type.startsWith("consul_"))) setSelectedIdType("consulaire");
      else if (d.some((doc: KycDoc) => doc.type.startsWith("passport_"))) setSelectedIdType("passeport");
      else if (d.some((doc: KycDoc) => doc.type.startsWith("permis_")))   setSelectedIdType("permis");
    }).catch(() => {}).finally(() => setDocsLoading(false));
  }, []);

  useEffect(() => {
    if (emailVerified && openStep === 1) setOpenStep(2);
  }, [emailVerified, openStep]);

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
        setOpenStep(2);
      } else { toast.error("Code incorrect ou expiré"); }
    } catch { toast.error("Erreur de vérification"); }
    finally { setEmailLoading(false); }
  }

  async function sendPhoneCode() {
    if (!telephone) { toast.error("Renseignez votre téléphone dans le profil"); return; }
    setPhoneLoading(true);
    try {
      const res = await fetch("/api/verify/phone/send", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telephone }),
      });
      if (!res.ok) throw new Error();
      setPhoneStep("sent");
      toast.success("Code SMS envoyé au " + telephone);
    } catch { toast.error("Erreur d'envoi du SMS"); }
    finally { setPhoneLoading(false); }
  }

  async function verifyPhoneCode() {
    if (phoneCode.length < 4) return;
    setPhoneLoading(true);
    try {
      const res = await fetch("/api/verify/phone/check", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telephone, code: phoneCode }),
      });
      if (res.ok) {
        setPhoneVerified(true);
        setPhoneStep("idle");
        toast.success("Numéro vérifié !");
        setOpenStep(3);
      } else { toast.error("Code incorrect ou expiré"); }
    } catch { toast.error("Erreur de vérification"); }
    finally { setPhoneLoading(false); }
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
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleSignOutAll() {
    setSigningOut(true);
    try { await signOut(); router.push("/sign-in"); }
    catch { toast.error("Erreur lors de la déconnexion"); setSigningOut(false); }
  }

  function onDocUploaded(doc: KycDoc) {
    setDocs(prev => {
      const idx = prev.findIndex(d => d.type === doc.type);
      if (idx >= 0) { const next = [...prev]; next[idx] = doc; return next; }
      return [...prev, doc];
    });
  }

  const idOption = ID_DOC_OPTIONS.find(o => o.id === selectedIdType);
  const requiredDocs = idOption?.docs ?? [];
  const approvedCount = requiredDocs.filter(d => docs.find(dd => dd.type === d.type)?.statut === "APPROVED").length;
  const totalRequired = requiredDocs.length;
  const allDocsApproved = totalRequired > 0 && approvedCount === totalRequired;

  const step1Status: StepStatus = emailVerified ? "done" : openStep === 1 ? "active" : "pending";
  const step2Status: StepStatus = phoneVerified ? "done" : openStep === 2 ? "active" : "pending";
  const step3Status: StepStatus = allDocsApproved ? "done" : openStep === 3 ? "active" : "pending";

  const twoFAEnabled  = user?.twoFactorEnabled ?? false;
  const passwordValid = currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  return (
    <>
      <DashboardHeader title="Vérification KYC" subtitle="Activez votre compte en 3 étapes" />
      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-2xl mx-auto space-y-4">

          {/* Progress bar */}
          <div className="flex items-center gap-2 p-4 bg-card border border-border rounded-2xl">
            <StepIndicator n={1} status={step1Status} label="Email" sublabel="Vérification email" />
            <div className={cn("flex-1 h-0.5 rounded mx-1", step1Status === "done" ? "bg-emerald-400" : "bg-border")} />
            <StepIndicator n={2} status={step2Status} label="Téléphone" sublabel="Vérification SMS" />
            <div className={cn("flex-1 h-0.5 rounded mx-1", step2Status === "done" ? "bg-emerald-400" : "bg-border")} />
            <StepIndicator n={3} status={step3Status} label="Documents" sublabel="Pièce d'identité" />
          </div>

          {/* ── Étape 1 : Email ── */}
          <Card className="border-0 shadow-sm overflow-hidden">
            <button
              className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
              onClick={() => setOpenStep(openStep === 1 ? 3 : 1)}
            >
              <div className="flex items-center gap-3">
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
                  emailVerified ? "bg-emerald-100" : "bg-blue-50")}>
                  <Mail size={16} className={emailVerified ? "text-emerald-600" : "text-blue-600"} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold">Étape 1 — Vérification email</p>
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
                <ChevronDown size={14} className={cn("text-muted-foreground transition-transform", openStep === 1 && "rotate-180")} />
              </div>
            </button>

            {openStep === 1 && !emailVerified && (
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

          {/* ── Étape 2 : Téléphone ── */}
          <Card className="border-0 shadow-sm overflow-hidden">
            <button
              className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
              onClick={() => setOpenStep(openStep === 2 ? 1 : 2)}
            >
              <div className="flex items-center gap-3">
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
                  phoneVerified ? "bg-emerald-100" : "bg-muted")}>
                  <Phone size={16} className={phoneVerified ? "text-emerald-600" : "text-muted-foreground"} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold">Étape 2 — Vérification téléphone</p>
                  <p className={cn("text-xs", phoneVerified ? "text-emerald-600 font-medium" : "text-muted-foreground")}>
                    {phoneVerified ? `✓ ${telephone}` : telephone || "Aucun numéro renseigné"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {phoneVerified
                  ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs gap-1"><CheckCircle2 size={11} />Vérifié</Badge>
                  : <Badge variant="outline" className="text-xs text-muted-foreground">En attente</Badge>
                }
                <ChevronDown size={14} className={cn("text-muted-foreground transition-transform", openStep === 2 && "rotate-180")} />
              </div>
            </button>

            {openStep === 2 && !phoneVerified && (
              <CardContent className="pt-0 pb-4 space-y-3 border-t border-border">
                {!telephone ? (
                  <div className="pt-2 flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded-xl p-3">
                    <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                    Renseignez votre numéro dans <a href="/dashboard/profil" className="underline font-medium">Mon profil</a> puis revenez ici.
                  </div>
                ) : (
                  <div className="pt-2 space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Un SMS avec un code de vérification sera envoyé au <strong>{telephone}</strong>.
                    </p>
                    {phoneStep === "idle" ? (
                      <Button className="gap-2 bg-blue-600 hover:bg-blue-700" onClick={sendPhoneCode} disabled={phoneLoading}>
                        {phoneLoading ? <Loader2 size={14} className="animate-spin" /> : <Phone size={14} />}
                        Envoyer le code SMS
                      </Button>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Input
                            value={phoneCode}
                            onChange={e => setPhoneCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                            placeholder="Code SMS"
                            className="h-10 text-base font-mono tracking-widest max-w-[200px]"
                            maxLength={6}
                          />
                          <Button onClick={verifyPhoneCode} disabled={phoneCode.length < 4 || phoneLoading}
                            className="bg-blue-600 hover:bg-blue-700">
                            {phoneLoading ? <Loader2 size={14} className="animate-spin" /> : "Vérifier"}
                          </Button>
                        </div>
                        <button onClick={() => { setPhoneStep("idle"); setPhoneCode(""); }}
                          className="text-xs text-muted-foreground hover:text-foreground">
                          Renvoyer un code
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          {/* ── Étape 3 : Documents ── */}
          <Card className="border-0 shadow-sm overflow-hidden">
            <button
              className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
              onClick={() => setOpenStep(openStep === 3 ? 1 : 3)}
            >
              <div className="flex items-center gap-3">
                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
                  allDocsApproved ? "bg-emerald-100" : "bg-muted")}>
                  <Shield size={16} className={allDocsApproved ? "text-emerald-600" : "text-muted-foreground"} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold">Étape 3 — Documents d&apos;identité</p>
                  <p className={cn("text-xs", allDocsApproved ? "text-emerald-600 font-medium" : "text-muted-foreground")}>
                    {allDocsApproved
                      ? "✓ Tous les documents approuvés"
                      : totalRequired > 0
                        ? `${approvedCount} / ${totalRequired} document${totalRequired > 1 ? "s" : ""} approuvé${approvedCount > 1 ? "s" : ""}`
                        : "Aucun document soumis"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {allDocsApproved
                  ? <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs gap-1"><CheckCircle2 size={11} />Approuvés</Badge>
                  : totalRequired > 0
                    ? <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs">En cours</Badge>
                    : <Badge variant="outline" className="text-xs text-muted-foreground">À soumettre</Badge>
                }
                <ChevronDown size={14} className={cn("text-muted-foreground transition-transform", openStep === 3 && "rotate-180")} />
              </div>
            </button>

            {openStep === 3 && (
              <CardContent className="pt-0 pb-4 border-t border-border">
                {docsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 size={20} className="animate-spin text-muted-foreground" />
                  </div>
                ) : !selectedIdType ? (
                  <div className="pt-4 space-y-3">
                    <p className="text-sm text-muted-foreground">Choisissez votre pièce d&apos;identité :</p>
                    {ID_DOC_OPTIONS.map(({ id, label, sublabel, icon: Icon }) => (
                      <button key={id} onClick={() => setSelectedIdType(id)}
                        className="w-full flex items-center gap-4 p-3 rounded-xl border-2 border-border hover:border-blue-400 hover:bg-blue-50/50 text-left transition-all group">
                        <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center flex-shrink-0 group-hover:bg-blue-100 transition-colors">
                          <Icon size={18} className="text-muted-foreground group-hover:text-blue-600 transition-colors" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{label}</p>
                          <p className="text-xs text-muted-foreground">{sublabel}</p>
                        </div>
                        <ArrowLeft size={14} className="text-muted-foreground rotate-180 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                ) : idOption ? (
                  <div className="pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <idOption.icon size={15} className="text-muted-foreground" />
                        <span className="text-sm font-medium">{idOption.label}</span>
                      </div>
                      <button onClick={() => setSelectedIdType(null)}
                        className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                        <ArrowLeft size={11} /> Changer
                      </button>
                    </div>
                    {idOption.docs.map(d => (
                      <DocUploadCard
                        key={d.type} docType={d.type} label={d.label} desc={d.desc}
                        existingDoc={docs.find(dd => dd.type === d.type)} onUploaded={onDocUploaded}
                      />
                    ))}
                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700">
                      <p className="font-semibold mb-1">Délai de vérification</p>
                      <p>Notre équipe examine vos documents sous <strong>24 à 48h</strong>. Vous recevrez un email de confirmation.</p>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            )}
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

              {/* 2FA */}
              <div className={cn(
                "flex items-center justify-between p-4 rounded-xl border transition-colors",
                twoFAEnabled ? "border-emerald-200 bg-emerald-50/40" : "border-border"
              )}>
                <div className="flex items-center gap-3">
                  <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
                    twoFAEnabled ? "bg-emerald-50" : "bg-muted")}>
                    <Smartphone size={15} className={twoFAEnabled ? "text-emerald-600" : "text-muted-foreground"} />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Authentification à 2 facteurs</p>
                    <p className="text-xs text-muted-foreground">
                      {twoFAEnabled ? "Activée — votre compte est mieux protégé" : "Désactivée — fortement recommandée"}
                    </p>
                  </div>
                </div>
                <Button size="sm" variant={twoFAEnabled ? "outline" : "default"}
                  className={cn("gap-1.5 flex-shrink-0", !twoFAEnabled && "bg-blue-600 hover:bg-blue-700")}
                  onClick={() => openUserProfile()}>
                  {twoFAEnabled ? "Gérer" : "Activer"}
                </Button>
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

        </div>
      </div>
    </>
  );
}
