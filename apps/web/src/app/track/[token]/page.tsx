"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Loader } from "@googlemaps/js-api-loader";
import { MapPin, Navigation, Car, CheckCircle } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";

const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#1e293b" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#1e293b" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f172a" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#334155" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1e293b" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "administrative.country", elementType: "geometry.stroke", stylers: [{ color: "#475569" }, { weight: 1 }] },
  { featureType: "administrative.province", stylers: [{ visibility: "off" }] },
];

interface TrackingData {
  tracking_active: boolean;
  driver_lat: number | null;
  driver_lng: number | null;
  driver_name: string | null;
  vehicle_name: string | null;
  depart_adresse: string;
  arrivee_adresse: string;
  statut: string;
  client_prenom: string;
}

export default function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { t } = useLang();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const loaderRef = useRef<Loader | null>(null);

  const [token, setToken] = useState<string | null>(null);
  const [data, setData] = useState<TrackingData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    params.then((p) => setToken(p.token));
  }, [params]);

  const fetchTracking = useCallback(async (tok: string) => {
    try {
      const res = await fetch(`/api/track/${tok}`);
      if (res.status === 404) {
        setNotFound(true);
        return null;
      }
      const json: TrackingData = await res.json();
      setData(json);
      return json;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    fetchTracking(token);
  }, [token, fetchTracking]);

  useEffect(() => {
    if (!data?.tracking_active || !data.driver_lat || !data.driver_lng) return;
    if (mapReady) return;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
    if (!apiKey) return;

    loaderRef.current = new Loader({ apiKey, version: "weekly" });
    loaderRef.current.load().then(() => {
      if (!mapRef.current) return;

      const position = { lat: data.driver_lat!, lng: data.driver_lng! };

      const map = new google.maps.Map(mapRef.current, {
        center: position,
        zoom: 15,
        styles: MAP_STYLES,
        disableDefaultUI: true,
        zoomControl: true,
      });

      const marker = new google.maps.Marker({
        position,
        map,
        icon: {
          path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
          scale: 6,
          fillColor: "#3b82f6",
          fillOpacity: 1,
          strokeColor: "#ffffff",
          strokeWeight: 2,
        },
        title: data.driver_name ?? t("trk_driver_marker_fallback"),
      });

      mapInstanceRef.current = map;
      markerRef.current = marker;
      setMapReady(true);
    });
  }, [data, mapReady]);

  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current || !markerRef.current) return;
    if (!data?.driver_lat || !data?.driver_lng) return;

    const position = { lat: data.driver_lat, lng: data.driver_lng };
    markerRef.current.setPosition(position);
    mapInstanceRef.current.panTo(position);
  }, [data, mapReady]);

  useEffect(() => {
    if (!token) return;
    if (data?.statut === "COMPLETED") return;

    const interval = setInterval(() => {
      fetchTracking(token);
    }, 10_000);

    return () => clearInterval(interval);
  }, [token, data?.statut, fetchTracking]);

  if (notFound) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center space-y-3">
          <MapPin className="mx-auto h-12 w-12 text-slate-500" />
          <p className="text-slate-300 text-lg font-medium">{t("trk_not_found_title")}</p>
          <p className="text-slate-500 text-sm">{t("trk_not_found_desc")}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
          <p className="text-slate-400 text-sm">{t("trk_loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-slate-900 overflow-hidden">
      {data.statut === "COMPLETED" ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center space-y-4">
            <CheckCircle className="mx-auto h-16 w-16 text-green-400" />
            <p className="text-white text-2xl font-semibold">{t("trk_completed_title")}</p>
            <p className="text-slate-400 text-sm">
              {t("trk_completed_thanks", { name: data.client_prenom })}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div ref={mapRef} className="absolute inset-0 w-full h-full" />

          {!data.tracking_active && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm">
              <div className="text-center space-y-4 px-6">
                <div className="relative mx-auto h-16 w-16">
                  <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" />
                  <div className="relative flex items-center justify-center h-16 w-16 rounded-full bg-slate-800 border border-slate-600">
                    <Navigation className="h-7 w-7 text-blue-400" />
                  </div>
                </div>
                <p className="text-white text-lg font-medium">{t("trk_waiting_driver")}</p>
                <p className="text-slate-400 text-sm">{t("trk_waiting_desc")}</p>
              </div>
            </div>
          )}

          <div className="absolute bottom-0 left-0 right-0 z-10 p-4">
            <div className="bg-slate-900/90 backdrop-blur-sm border border-slate-700 rounded-2xl p-4 space-y-3 max-w-sm mx-auto">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500/20 shrink-0">
                  <Car className="h-5 w-5 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-white font-semibold text-sm truncate">
                    {data.driver_name ?? t("trk_driver_fallback")}
                  </p>
                  <p className="text-slate-400 text-xs truncate">{data.vehicle_name}</p>
                </div>
                {data.tracking_active && (
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-green-400 shrink-0">
                    <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                    {t("trk_en_route")}
                  </span>
                )}
              </div>

              <div className="border-t border-slate-700 pt-3 space-y-2">
                <div className="flex gap-2 text-xs">
                  <MapPin className="h-3.5 w-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <span className="text-slate-300 leading-tight">{data.depart_adresse}</span>
                </div>
                <div className="flex gap-2 text-xs">
                  <MapPin className="h-3.5 w-3.5 text-green-400 shrink-0 mt-0.5" />
                  <span className="text-slate-300 leading-tight">{data.arrivee_adresse}</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
