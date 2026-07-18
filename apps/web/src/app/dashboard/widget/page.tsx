"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, ExternalLink, Check, Car, MapPin, Package, Lock, Share2, Clock, Code2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ModuleId = "vtc" | "location" | "livraison";

interface Module {
  id:          ModuleId;
  mode:        string;
  label:       string;
  description: string;
  icon:        React.ElementType;
  color:       string;
  bg:          string;
  border:      string;
  query:       string;
  // Le widget embarqué ne sait aujourd'hui gérer que le flow VTC — les autres modules
  // ne doivent pas afficher de lien de réservation partageable tant qu'ils ne sont pas construits.
  implemented: boolean;
}

const MODULES: Module[] = [
  {
    id:          "vtc",
    mode:        "VTC",
    label:       "VTC",
    description: "Réservation de véhicules avec chauffeur",
    icon:        Car,
    color:       "text-blue-600",
    bg:          "bg-blue-50",
    border:      "border-blue-200",
    query:       "",
    implemented: true,
  },
  {
    id:          "location",
    mode:        "LOCATION",
    label:       "Location",
    description: "Location de véhicules sans chauffeur",
    icon:        MapPin,
    color:       "text-violet-600",
    bg:          "bg-violet-50",
    border:      "border-violet-200",
    query:       "?module=location",
    implemented: false,
  },
  {
    id:          "livraison",
    mode:        "DELIVERY",
    label:       "Livraison",
    description: "Commande de livraison / coursier",
    icon:        Package,
    color:       "text-emerald-600",
    bg:          "bg-emerald-50",
    border:      "border-emerald-200",
    query:       "?module=livraison",
    implemented: false,
  },
];

export default function LiensReservationPage() {
  const { data } = useStore();
  const { t } = useLang();
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const token = data.tenant?.widget_token ?? "";
  const modes = data.tenant?.mode ?? ["VTC"];

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  function reserveLink(mod: Module) {
    return `${origin}/reserve/${token}${mod.query}`;
  }

  function embedCode(mod: Module) {
    const frameId = `tobidrive-widget-${mod.id}`;
    return `<iframe
  id="${frameId}"
  src="${reserveLink(mod)}"
  width="100%"
  height="900"
  style="border:none;max-width:1020px;"
  allow="geolocation"
  title="Réservation ${mod.label}"
></iframe>
<script>
(function () {
  var frame = document.getElementById("${frameId}");
  window.addEventListener("message", function (event) {
    if (!event.data || event.data.type !== "tobidrive:widget-resize") return;
    if (window.innerWidth >= 768) return;
    frame.style.height = event.data.height + "px";
  });
})();
</script>`;
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success(t("wid_link_copied"));
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error(t("wid_link_copy_error"));
    }
  }

  function share(mod: Module) {
    const link = reserveLink(mod);
    if (navigator.share) {
      navigator.share({ title: `Réservation ${mod.label}`, url: link });
    } else {
      copy(link, `share-${mod.id}`);
    }
  }

  return (
    <>
      <DashboardHeader
        title={t("nav_widget")}
        subtitle={t("sub_widget")}
      />
      <div className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-6">

        {/* Token manquant */}
        {!token && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            <Lock size={16} className="flex-shrink-0" />
            <span>{t("wid_no_token")}</span>
          </div>
        )}

        {/* Grille des modules — uniquement ceux activés à l'inscription (tenant.mode) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {MODULES.filter((mod) => modes.includes(mod.mode)).map((mod) => {
          const Icon = mod.icon;
          const link = token ? reserveLink(mod) : "";

          return (
            <Card
              key={mod.id}
              className={cn("border shadow-sm transition-all", `border-l-4 ${mod.border}`)}
            >
              <CardContent className="p-5 space-y-4">
                {/* En-tête */}
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", mod.bg)}>
                    <Icon size={16} className={mod.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm">{mod.label}</p>
                      {!mod.implemented && (
                        <Badge variant="outline" className="text-xs text-amber-600 border-amber-200 gap-1">
                          <Clock size={10} /> Bientôt disponible
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{mod.description}</p>
                  </div>
                </div>

                {/* Module pas encore disponible dans le widget */}
                {!mod.implemented && (
                  <p className="text-xs text-muted-foreground">
                    La réservation en ligne pour ce module est en cours de développement. Le module est activé sur votre compte, mais aucun lien de réservation n&apos;est disponible pour le moment.
                  </p>
                )}

                {/* Lien */}
                {mod.implemented && token && (
                  <>
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-muted/40 border border-border">
                      <p className="flex-1 text-xs font-mono text-muted-foreground truncate">
                        {link}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 flex-1"
                        onClick={() => copy(link, mod.id)}
                      >
                        {copied === mod.id
                          ? <><Check size={13} /> {t("wid_link_copied")}</>
                          : <><Copy size={13} /> {t("wid_copy")}</>
                        }
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 flex-1"
                        onClick={() => window.open(link, "_blank")}
                      >
                        <ExternalLink size={13} /> {t("wid_open")}
                      </Button>
                      <Button
                        size="sm"
                        className={cn("gap-1.5 flex-1 text-white", {
                          "bg-blue-600 hover:bg-blue-700":    mod.id === "vtc",
                          "bg-violet-600 hover:bg-violet-700": mod.id === "location",
                          "bg-emerald-600 hover:bg-emerald-700": mod.id === "livraison",
                        })}
                        onClick={() => share(mod)}
                      >
                        <Share2 size={13} /> {t("wid_share")}
                      </Button>
                    </div>

                    {/* Code iframe à intégrer sur un site externe */}
                    <div className="space-y-1.5 pt-1">
                      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Code2 size={13} /> {t("wid_integrate")}
                      </p>
                      <pre className="p-3 rounded-xl bg-muted/40 border border-border text-[11px] font-mono text-muted-foreground overflow-x-auto whitespace-pre-wrap break-all">
                        {embedCode(mod)}
                      </pre>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 w-full"
                        onClick={() => copy(embedCode(mod), `embed-${mod.id}`)}
                      >
                        {copied === `embed-${mod.id}`
                          ? <><Check size={13} /> {t("wid_code_copied")}</>
                          : <><Copy size={13} /> {t("wid_copy_iframe")}</>
                        }
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
        </div>

        {/* Info */}
        <div className="rounded-xl border border-border p-4 text-sm text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Comment utiliser ce lien ?</p>
          <ul className="text-xs space-y-1 list-disc list-inside">
            <li>Partagez le lien par WhatsApp, SMS, email ou réseaux sociaux</li>
            <li>Le client ouvre le lien et remplit le formulaire de réservation</li>
            <li>La réservation apparaît directement dans votre tableau de bord</li>
            <li>Chaque lien est unique et strictement lié à votre compte</li>
          </ul>
        </div>

      </div>
    </>
  );
}
