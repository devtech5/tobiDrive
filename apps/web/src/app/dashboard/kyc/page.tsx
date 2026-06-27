"use client";

import { useState } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2, Loader2, CreditCard,
  Mail, ChevronDown, User,
  Lock, Smartphone, LogOut, Eye, EyeOff, X, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Tab = "compte" | "securite";

export default function KycPage() {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>("compte");

  const emailAddress  = user?.primaryEmailAddress?.emailAddress ?? "";
  const emailVerified = user?.primaryEmailAddress?.verification.status === "verified";
  const [emailStep, setEmailStep]     = useState<"idle" | "sent">("idle");
  const [emailCode, setEmailCode]     = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [step1Open, setStep1Open]     = useState(!emailVerified);

  const [showPasswordForm, setShowPasswordForm]   = useState(false);
  const [currentPassword, setCurrentPassword]     = useState("");
  const [newPassword, setNewPassword]             = useState("");
  const [confirmPassword, setConfirmPassword]     = useState("");
  const [showCurrent, setShowCurrent]             = useState(false);
  const [showNew, setShowNew]                     = useState(false);
  const [changingPassword, setChangingPassword]   = useState(false);
  const [signingOut, setSigningOut]               = useState(false);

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
        setStep1Open(false);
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

  const twoFAEnabled  = user?.twoFactorEnabled ?? false;
  const passwordValid = currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "compte",   label: "Compte",   icon: User },
    { id: "securite", label: "Sécurité", icon: ShieldCheck },
  ];

  return (
    <>
      <DashboardHeader title="Profil & Sécurité" subtitle="Gérez votre compte et vos paramètres de sécurité" />
      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-2xl mx-auto space-y-4">

          {/* ── Tab switcher ── */}
          <div className="flex gap-1 p-1 bg-muted rounded-xl">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-all",
                  activeTab === id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon size={15} />
                {label}
                {id === "compte" && !emailVerified && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                )}
                {id === "securite" && !twoFAEnabled && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                )}
              </button>
            ))}
          </div>

          {/* ── Onglet Compte ── */}
          {activeTab === "compte" && (
            <Card className="border-0 shadow-sm overflow-hidden">
              <button
                className="w-full flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                onClick={() => setStep1Open(v => !v)}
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
                  <ChevronDown size={14} className={cn("text-muted-foreground transition-transform", step1Open && "rotate-180")} />
                </div>
              </button>

              {step1Open && !emailVerified && (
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
          )}

          {/* ── Onglet Sécurité ── */}
          {activeTab === "securite" && (
            <div className="space-y-3">

              {/* Mot de passe */}
              <Card className="border-0 shadow-sm overflow-hidden">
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
                  <CardContent className="space-y-3 border-t border-border pt-4 pb-4">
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
                  </CardContent>
                )}
              </Card>

              {/* 2FA */}
              <Card className={cn(
                "border-0 shadow-sm overflow-hidden",
                !twoFAEnabled && "ring-1 ring-amber-300"
              )}>
                <div className={cn(
                  "flex items-center justify-between p-4 transition-colors",
                  twoFAEnabled ? "" : "bg-amber-50"
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0",
                      twoFAEnabled ? "bg-emerald-100" : "bg-amber-100")}>
                      <Smartphone size={15} className={twoFAEnabled ? "text-emerald-600" : "text-amber-600"} />
                    </div>
                    <div>
                      <p className={cn("text-sm font-medium", !twoFAEnabled && "text-amber-900")}>
                        Authentification à 2 facteurs
                      </p>
                      <p className={cn("text-xs", twoFAEnabled ? "text-muted-foreground" : "text-amber-700 font-medium")}>
                        {twoFAEnabled
                          ? "Activée — votre compte est mieux protégé"
                          : "⚠ Non configurée — activez-la pour sécuriser votre compte"}
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant={twoFAEnabled ? "outline" : "default"}
                    className={cn("gap-1.5 flex-shrink-0", !twoFAEnabled && "bg-amber-500 hover:bg-amber-600 border-amber-500")}
                    onClick={() => openUserProfile()}>
                    {twoFAEnabled ? "Gérer" : "Activer"}
                  </Button>
                </div>
              </Card>

              {/* Sessions */}
              <Card className="border-0 shadow-sm">
                <div className="flex items-center justify-between p-4">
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
              </Card>

            </div>
          )}

        </div>
      </div>
    </>
  );
}
