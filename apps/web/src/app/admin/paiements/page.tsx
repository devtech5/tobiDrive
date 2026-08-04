"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, HelpCircle, RefreshCw, CreditCard } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

interface GatewayCheck {
  tenant_id: string;
  tenant_nom: string;
  tenant_email: string;
  actif: boolean;
  sandbox_declare: boolean;
  cle_presente: boolean;
  cle_valide: boolean | null;
  mode_reel: "live" | "test" | null;
  erreur: string | null;
}

interface Report {
  summary: { total: number; valides: number; invalides: number; sans_cle: number };
  results: GatewayCheck[];
}

export default function AdminPaiementsPage() {
  const { t } = useLang();
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/verify-stripe-keys");
      if (!res.ok) throw new Error("Erreur");
      setReport(await res.json());
    } catch {
      toast.error(t("adp_err_load"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  function statusBadge(g: GatewayCheck) {
    if (g.cle_valide === true) {
      return (
        <Badge className="bg-emerald-600/20 text-emerald-300 border border-emerald-700/50 text-xs gap-1">
          <CheckCircle size={11} /> {t("adp_badge_valide")}
        </Badge>
      );
    }
    if (g.cle_valide === false) {
      return (
        <Badge className="bg-red-600/20 text-red-300 border border-red-700/50 text-xs gap-1">
          <XCircle size={11} /> {t("adp_badge_invalide")}
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="bg-slate-700 text-slate-300 border-0 text-xs gap-1">
        <HelpCircle size={11} /> {t("adp_badge_sans_cle")}
      </Badge>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white p-6">
      <div className="max-w-5xl mx-auto">

        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{t("adp_title")}</h1>
            <p className="text-slate-400 text-sm mt-1">{t("adp_subtitle")}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={fetchReport}
            className="border-slate-700 text-slate-300 hover:bg-slate-800 gap-2"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            {t("adp_refresh")}
          </Button>
        </div>

        {report && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wide">{t("adp_total")}</p>
              <p className="text-xl font-bold text-white mt-1">{report.summary.total}</p>
            </div>
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wide">{t("adp_valides")}</p>
              <p className="text-xl font-bold text-emerald-400 mt-1">{report.summary.valides}</p>
            </div>
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wide">{t("adp_invalides")}</p>
              <p className="text-xl font-bold text-red-400 mt-1">{report.summary.invalides}</p>
            </div>
            <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wide">{t("adp_sans_cle")}</p>
              <p className="text-xl font-bold text-slate-400 mt-1">{report.summary.sans_cle}</p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : !report || report.results.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <CreditCard size={48} className="text-slate-600 mb-4" />
            <p className="text-slate-400 text-lg font-medium">{t("adp_empty")}</p>
          </div>
        ) : (
          <div className="bg-slate-800/60 border border-slate-700 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700 text-left text-xs text-slate-500 uppercase tracking-wide">
                  <th className="px-4 py-3 font-medium">{t("adp_col_tenant")}</th>
                  <th className="px-4 py-3 font-medium">{t("adp_col_actif")}</th>
                  <th className="px-4 py-3 font-medium">{t("adp_col_mode")}</th>
                  <th className="px-4 py-3 font-medium">{t("adp_col_mode_reel")}</th>
                  <th className="px-4 py-3 font-medium">{t("adp_col_statut")}</th>
                  <th className="px-4 py-3 font-medium">{t("adp_col_erreur")}</th>
                </tr>
              </thead>
              <tbody>
                {report.results.map(g => (
                  <tr key={g.tenant_id} className="border-b border-slate-800 last:border-0">
                    <td className="px-4 py-3">
                      <p className="text-white font-medium">{g.tenant_nom}</p>
                      <p className="text-slate-500 text-xs">{g.tenant_email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-block w-2 h-2 rounded-full", g.actif ? "bg-emerald-500" : "bg-slate-600")} />
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {g.sandbox_declare ? t("adp_mode_test") : t("adp_mode_live")}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      {g.mode_reel ? (g.mode_reel === "live" ? t("adp_mode_live") : t("adp_mode_test")) : "—"}
                    </td>
                    <td className="px-4 py-3">{statusBadge(g)}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">{g.erreur ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
