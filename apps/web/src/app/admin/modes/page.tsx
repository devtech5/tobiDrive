"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle, XCircle, ArrowRight, Clock } from "lucide-react";
import { useLang, type Lang } from "@/contexts/LanguageContext";

const LOCALE_BY_LANG: Record<Lang, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

interface ModeRequest {
  id: string;
  tenant_id: string;
  mode_actuel: string[];
  mode_demande: string[];
  message: string | null;
  statut: string;
  created_at: string;
  tenant: {
    id: string;
    nom: string;
    email: string;
    mode: string[];
  };
}

export default function AdminModesPage() {
  const { t, lang } = useLang();
  const locale = LOCALE_BY_LANG[lang];
  const MODE_LABELS: Record<string, string> = {
    VTC: "VTC",
    LOCATION: t("nav_location_group"),
    DELIVERY: t("nav_delivery_group"),
  };
  const [requests, setRequests] = useState<ModeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminMessages, setAdminMessages] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/modes");
      if (!res.ok) throw new Error("Erreur");
      const data = await res.json();
      setRequests(data);
    } catch {
      toast.error(t("adm_modes_err_load"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  async function handleAction(id: string, statut: "APPROVED" | "REJECTED") {
    setProcessing(id);
    try {
      const res = await fetch(`/api/admin/modes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut, admin_message: adminMessages[id] ?? "" }),
      });
      if (!res.ok) throw new Error("Erreur");
      toast.success(statut === "APPROVED" ? t("adm_modes_toast_approved") : t("adm_modes_toast_rejected"));
      await fetchRequests();
    } catch {
      toast.error(t("adm_modes_err_generic"));
    } finally {
      setProcessing(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white p-6">
      <div className="max-w-4xl mx-auto">

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">{t("adm_modes_title")}</h1>
          <p className="text-slate-400 text-sm mt-1">
            {t("adm_modes_subtitle")}
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <CheckCircle size={48} className="text-slate-600 mb-4" />
            <p className="text-slate-400 text-lg font-medium">{t("adm_modes_empty")}</p>
            <p className="text-slate-600 text-sm mt-1">{t("adm_modes_empty_sub")}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map(req => (
              <div
                key={req.id}
                className="bg-slate-800/60 border border-slate-700 rounded-2xl p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-white font-semibold text-lg">{req.tenant.nom}</p>
                    <p className="text-slate-400 text-sm">{req.tenant.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 flex-shrink-0">
                    <Clock size={12} />
                    {new Date(req.created_at).toLocaleDateString(locale, {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex gap-2 flex-wrap">
                    {req.mode_actuel.map(m => (
                      <Badge
                        key={m}
                        variant="secondary"
                        className="bg-slate-700 text-slate-300 border-0 text-xs"
                      >
                        {MODE_LABELS[m] ?? m}
                      </Badge>
                    ))}
                  </div>
                  <ArrowRight size={16} className="text-slate-500 flex-shrink-0" />
                  <div className="flex gap-2 flex-wrap">
                    {req.mode_demande.map(m => (
                      <Badge
                        key={m}
                        className="bg-blue-600/20 text-blue-300 border border-blue-700/50 text-xs"
                      >
                        {MODE_LABELS[m] ?? m}
                      </Badge>
                    ))}
                  </div>
                </div>

                {req.message && (
                  <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-3">
                    <p className="text-xs text-slate-500 mb-1 uppercase tracking-wide font-medium">
                      {t("adm_modes_operator_message")}
                    </p>
                    <p className="text-slate-300 text-sm">{req.message}</p>
                  </div>
                )}

                <Textarea
                  placeholder={t("adm_modes_message_placeholder")}
                  value={adminMessages[req.id] ?? ""}
                  onChange={e =>
                    setAdminMessages(prev => ({ ...prev, [req.id]: e.target.value }))
                  }
                  rows={2}
                  className="resize-none bg-slate-900/60 border-slate-700 text-white placeholder:text-slate-600 text-sm"
                />

                <div className="flex gap-3">
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 flex-1 sm:flex-none"
                    disabled={processing === req.id}
                    onClick={() => handleAction(req.id, "APPROVED")}
                  >
                    <CheckCircle size={14} />
                    {t("adm_modes_approve")}
                  </Button>
                  <Button
                    variant="outline"
                    className="border-red-700 text-red-400 hover:bg-red-950 hover:text-red-300 gap-2 flex-1 sm:flex-none"
                    disabled={processing === req.id}
                    onClick={() => handleAction(req.id, "REJECTED")}
                  >
                    <XCircle size={14} />
                    {t("adm_modes_reject")}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
