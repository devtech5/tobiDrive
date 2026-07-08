"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useStore } from "@/contexts/StoreContext";
import { useLang, type TKey } from "@/contexts/LanguageContext";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Users, Briefcase, Pencil, Power, Trash2, Search, Loader2 } from "lucide-react";

type VehicleType = "BERLINE" | "VAN" | "LIMOUSINE" | "MOTO" | "TRICYCLE" | "CAMIONNETTE";

const VEHICLE_EMOJIS: Record<VehicleType, string> = {
  BERLINE: "🚗", VAN: "🚐", LIMOUSINE: "🚙", MOTO: "🏍️", TRICYCLE: "🛺", CAMIONNETTE: "🚚",
};

function getVehicleTypeLabels(t: (key: TKey) => string): Record<VehicleType, string> {
  return {
    BERLINE: t("loc_veh_type_berline"), VAN: t("loc_veh_type_van"), LIMOUSINE: t("loc_veh_type_limousine"),
    MOTO: t("mkd_vehicle_moto"), TRICYCLE: t("mkd_vehicle_tricycle"), CAMIONNETTE: t("mkd_vehicle_camion"),
  };
}

type Vehicle = {
  id: string;
  nom: string;
  type: VehicleType;
  passagers: number | null;
  bagages: number | null;
  tarif_km: number | null;
  actif: boolean;
  module: string;
  photos: string[];
};

export default function VehiculesPage() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: storeData } = useStore();
  const { t } = useLang();
  const devise = storeData.settings.devise || "XOF";
  const VEHICLE_TYPE_LABELS = getVehicleTypeLabels(t);
  const [search, setSearch] = useState("");
  const [filterActif, setFilterActif] = useState<"all" | "actif" | "inactif">("all");
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  async function load() {
    try {
      const r = await fetch("/api/vehicles");
      if (r.ok) setVehicles(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = vehicles;
    if (filterActif === "actif") list = list.filter(v => v.actif);
    if (filterActif === "inactif") list = list.filter(v => !v.actif);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(v =>
        v.nom.toLowerCase().includes(q) ||
        VEHICLE_TYPE_LABELS[v.type].toLowerCase().includes(q)
      );
    }
    return list;
  }, [vehicles, search, filterActif]);

  async function toggleActif(v: Vehicle) {
    const r = await fetch(`/api/vehicles/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actif: !v.actif }),
    });
    if (r.ok) {
      toast.success(v.actif ? t("veh_deactivated") : t("veh_activated"));
      setVehicles(prev => prev.map(x => x.id === v.id ? { ...x, actif: !v.actif } : x));
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const r = await fetch(`/api/vehicles/${deleteTarget.id}`, { method: "DELETE" });
    if (r.ok) {
      toast.success(t("veh_deleted"));
      setVehicles(prev => prev.filter(x => x.id !== deleteTarget.id));
    }
    setDeleteTarget(null);
  }

  return (
    <>
      <DashboardHeader title={t("title_vehicules")} subtitle={t("sub_vehicules")} />
      <div className="flex-1 p-4 sm:p-6 space-y-4">

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t("veh_search_placeholder")} className="pl-9 h-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex items-center gap-1 bg-background border border-border rounded-xl px-1 py-1">
            {(["all", "actif", "inactif"] as const).map(v => (
              <button key={v} onClick={() => setFilterActif(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${filterActif === v ? "bg-blue-600 text-white" : "text-muted-foreground hover:text-foreground"}`}>
                {v === "all" ? "Tous" : v === "actif" ? "Actifs" : "Inactifs"}
                <span className="ml-1 opacity-70">
                  {v === "all" ? vehicles.length : vehicles.filter(x => v === "actif" ? x.actif : !x.actif).length}
                </span>
              </button>
            ))}
          </div>
          <Button size="sm" className="gap-2 bg-blue-600 hover:bg-blue-700 flex-shrink-0" onClick={() => router.push("/dashboard/vehicules/nouveau")}>
            <Plus size={14} /> <span className="hidden sm:inline">{t("veh_new")}</span><span className="sm:hidden">{t("btn_add")}</span>
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
            <Loader2 size={18} className="animate-spin" /> {t("rec_loading")}
          </div>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{filtered.length} véhicule{filtered.length > 1 ? "s" : ""}</p>
            <div className="grid gap-4">
              {filtered.length === 0 && (
                <Card className="border-0 shadow-sm">
                  <CardContent className="p-8 text-center text-sm text-muted-foreground">
                    {search || filterActif !== "all" ? t("veh_no_results") : t("empty_vehicles")}
                  </CardContent>
                </Card>
              )}
              {filtered.map(v => (
                <Card key={v.id} className={`border-0 shadow-sm transition-opacity ${!v.actif ? "opacity-60" : ""}`}>
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-muted flex items-center justify-center text-xl sm:text-2xl flex-shrink-0">
                          {VEHICLE_EMOJIS[v.type]}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <h3 className="font-semibold text-foreground text-sm sm:text-base">{v.nom}</h3>
                            <span className="text-xs text-muted-foreground hidden sm:inline">({VEHICLE_TYPE_LABELS[v.type]})</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${v.actif ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                              {v.actif ? "Actif" : "Inactif"}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
                            {v.passagers && <span className="flex items-center gap-1"><Users size={12} /> {v.passagers} pass.</span>}
                            {v.bagages !== null && <span className="flex items-center gap-1"><Briefcase size={12} /> {v.bagages} bag.</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => router.push(`/dashboard/vehicules/${v.id}`)} title="Modifier">
                          <Pencil size={13} />
                        </Button>
                        <Button
                          variant="outline" size="icon" className={`w-8 h-8 ${v.actif ? "text-amber-500 border-amber-200 hover:bg-amber-50" : ""}`}
                          onClick={() => toggleActif(v)} title={v.actif ? "Désactiver" : "Activer"}
                        >
                          <Power size={13} />
                        </Button>
                        <Button variant="outline" size="icon" className="w-8 h-8 text-muted-foreground hover:text-red-500 hover:border-red-200" onClick={() => setDeleteTarget(v)} title="Supprimer">
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </div>
                    <div className="flex gap-3 sm:gap-6 pt-2 border-t border-border/50 overflow-x-auto">
                      <div className="flex-shrink-0">
                        <p className="text-xs text-muted-foreground">/ km</p>
                        <p className="text-sm font-semibold whitespace-nowrap">{(v.tarif_km ?? 0).toLocaleString()} {devise}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      {/* AlertDialog Suppression */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("veh_delete_confirm_title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.nom} — {t("veh_delete_confirm_desc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("btn_cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600" onClick={confirmDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
