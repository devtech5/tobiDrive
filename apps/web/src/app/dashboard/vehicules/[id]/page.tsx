"use client";
import { useParams } from "next/navigation";
import { VehicleForm } from "../VehicleForm";

export default function ModifierVehiculePage() {
  const params = useParams<{ id: string }>();
  return <VehicleForm vehicleId={params.id} />;
}
