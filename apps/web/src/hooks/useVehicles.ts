"use client";
import { useState, useEffect } from "react";

export type VehicleOption = {
  id: string;
  nom: string;
  type: string;
  actif: boolean;
  tarif_base: number;
  tarif_km: number | null;
  tarif_minimum: number | null;
  passagers: number | null;
};

export function useVehicles() {
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);

  useEffect(() => {
    fetch("/api/vehicles")
      .then(r => r.ok ? r.json() : [])
      .then(setVehicles)
      .finally(() => setLoadingVehicles(false));
  }, []);

  return { vehicles, loadingVehicles };
}
