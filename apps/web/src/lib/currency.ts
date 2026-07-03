const RATES_TTL_SECONDS = 6 * 60 * 60; // 6h — l'API open.er-api.com se met à jour ~1x/jour

interface RatesResponse {
  result: string;
  base_code: string;
  rates: Record<string, number>;
}

export async function fetchRates(base: string): Promise<Record<string, number>> {
  const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`, {
    next: { revalidate: RATES_TTL_SECONDS },
  });

  if (!res.ok) throw new Error(`Impossible de récupérer les taux de change pour ${base}`);

  const json = (await res.json()) as RatesResponse;
  if (json.result !== "success") throw new Error(`Taux de change indisponibles pour ${base}`);

  return json.rates;
}

export async function convertAmount(amount: number, from: string, to: string): Promise<number> {
  if (from === to) return amount;
  const rates = await fetchRates(from);
  const rate = rates[to];
  if (rate === undefined) throw new Error(`Devise ${to} non supportée`);
  return amount * rate;
}

export function formatCurrency(amount: number, devise: string, locale = "fr-FR"): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: devise,
      maximumFractionDigits: devise === "XOF" || devise === "XAF" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString(locale)} ${devise}`;
  }
}
