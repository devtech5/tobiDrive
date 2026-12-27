// Calcul du prix d'une réservation publique, côté serveur.
// Miroir de apps/widget/src/lib/tariff.ts (affichage au client) : toute évolution des règles
// tarifaires se fait dans les deux fichiers, sinon les réservations sont refusées (prix différent).

export interface Point {
  lat: number;
  lng: number;
}

interface PricingForfait {
  vehicle_id: string | null;
  depart_lat: number | null;
  depart_lng: number | null;
  arrivee_lat: number | null;
  arrivee_lng: number | null;
  prix: number;
  sens: string;
  rayon_km: number;
}

interface FraisApproche {
  actif: boolean;
  lat: number | null;
  lng: number | null;
  prix_km: number;
  distance_min: number;
}

export interface PricingInput {
  vehicleId: string;
  tarifKm: number;
  distanceKm: number;
  roundTrip: boolean;
  optionsPrix: number[];
  rehausseurQty: number;
  rehausseurPrix: number;
  siegeAutoQty: number;
  siegeAutoPrix: number;
  depart: Point | null;
  arrivee: Point | null;
  fraisApproche: unknown; // colonne JSON de Settings
  forfaits: PricingForfait[];
}

export function haversineKm(a: Point, b: Point): number {
  const R = 6371;
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function findForfait({ forfaits, vehicleId, depart, arrivee }: PricingInput): PricingForfait | null {
  if (!depart || !arrivee) return null;
  return forfaits.find(f => {
    if (f.vehicle_id !== vehicleId) return false;
    if (f.depart_lat == null || f.depart_lng == null || f.arrivee_lat == null || f.arrivee_lng == null) return false;
    const a = { lat: f.depart_lat, lng: f.depart_lng };
    const b = { lat: f.arrivee_lat, lng: f.arrivee_lng };
    const near = (p: Point, q: Point) => haversineKm(p, q) <= f.rayon_km;
    return (near(depart, a) && near(arrivee, b)) || (f.sens === "BOTH" && near(depart, b) && near(arrivee, a));
  }) ?? null;
}

function fraisApproche(depart: Point | null, value: unknown): number {
  const frais = value as FraisApproche | null;
  if (!frais?.actif || !depart || frais.lat == null || frais.lng == null) return 0;
  const surplus = haversineKm(depart, { lat: frais.lat, lng: frais.lng }) - frais.distance_min;
  return surplus > 0 ? Math.round(surplus * frais.prix_km) : 0;
}

export function computeBookingPrice(input: PricingInput): number {
  const sieges = input.rehausseurQty * input.rehausseurPrix + input.siegeAutoQty * input.siegeAutoPrix;

  const forfait = findForfait(input);
  if (forfait) return Math.round(forfait.prix + sieges);

  let tarif = input.distanceKm * input.tarifKm;
  tarif += input.optionsPrix.reduce((sum, prix) => sum + prix, 0);
  tarif += sieges;
  tarif += fraisApproche(input.depart, input.fraisApproche);
  if (input.roundTrip) tarif = tarif * 2 * 0.9;
  return Math.round(tarif);
}

// Coordonnées reçues du navigateur ; (0, 0) signifie « non renseignées » (formulaire de la page publique)
export function parsePoint(lat: unknown, lng: unknown): Point | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180) || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}

// Nombre de sièges demandés, ramené à un entier entre 0 et le maximum proposé par l'opérateur
export function parseQuantity(value: unknown, max: number): number {
  const n = Math.floor(Number(value));
  return n > 0 ? Math.min(n, max) : 0;
}

// Distance routière selon Google, ou null si elle ne peut pas être obtenue (clé absente ou
// réservée aux navigateurs, service injoignable). Clé serveur dédiée : GOOGLE_MAPS_SERVER_KEY.
async function fetchRoadDistanceKm(depart: Point, arrivee: Point, apiKey: string): Promise<number | null> {
  const query = new URLSearchParams({
    origin: `${depart.lat},${depart.lng}`,
    destination: `${arrivee.lat},${arrivee.lng}`,
    mode: "driving",
    key: apiKey,
  });
  try {
    const res = await fetch(`https://maps.googleapis.com/maps/api/directions/json?${query}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    const data = await res.json();
    const meters = data.routes?.[0]?.legs?.[0]?.distance?.value;
    if (typeof meters === "number") return meters / 1000;
    console.warn("[booking-pricing] Distance Google indisponible :", data.status);
  } catch (e) {
    console.warn("[booking-pricing] Distance Google indisponible :", e instanceof Error ? e.message : e);
  }
  return null;
}

// La distance annoncée par le navigateur sert au prix : elle ne peut pas être plus courte que
// la ligne droite, ni nettement plus courte que l'itinéraire Google quand il est disponible.
export async function isPlausibleDistance(
  distanceKm: number,
  depart: Point,
  arrivee: Point,
  apiKey: string | null,
): Promise<boolean> {
  const TOLERANCE_KM = 1; // point d'adresse ramené sur la route la plus proche
  if (distanceKm + TOLERANCE_KM < haversineKm(depart, arrivee)) return false;
  const road = apiKey ? await fetchRoadDistanceKm(depart, arrivee, apiKey) : null;
  return road === null || distanceKm + TOLERANCE_KM >= road * 0.85;
}
