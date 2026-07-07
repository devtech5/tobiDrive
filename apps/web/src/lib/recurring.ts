export type RecurrenceFrequency = "DAILY" | "WEEKLY" | "MONTHLY";

export interface RecurrenceRule {
  frequence: RecurrenceFrequency;
  jours_semaine: number[]; // 0=dimanche … 6=samedi (WEEKLY)
  jour_du_mois: number | null; // 1-31 (MONTHLY)
  date_debut: Date;
  date_fin: Date | null;
  heure: string; // "HH:MM"
}

/** Combine une date (jour) avec l'heure "HH:MM" de la règle. */
function atTime(day: Date, heure: string): Date {
  const [h, m] = heure.split(":").map(Number);
  const d = new Date(day);
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
}

/**
 * Calcule les dates d'occurrence d'une règle de récurrence entre `from` et `to` (inclus).
 * Respecte date_debut/date_fin de la règle. Retourne des dates triées, avec l'heure incluse.
 */
export function computeOccurrences(rule: RecurrenceRule, from: Date, to: Date): Date[] {
  const start = new Date(Math.max(from.getTime(), rule.date_debut.getTime()));
  const end = rule.date_fin ? new Date(Math.min(to.getTime(), rule.date_fin.getTime())) : to;
  if (start > end) return [];

  const results: Date[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

  let iterations = 0;
  while (cursor <= endDay && iterations < 3660) { // garde-fou : ~10 ans de jours max
    iterations++;
    let matches = false;
    if (rule.frequence === "DAILY") {
      matches = true;
    } else if (rule.frequence === "WEEKLY") {
      matches = rule.jours_semaine.includes(cursor.getDay());
    } else if (rule.frequence === "MONTHLY") {
      matches = rule.jour_du_mois != null && cursor.getDate() === rule.jour_du_mois;
    }
    if (matches) results.push(atTime(cursor, rule.heure));
    cursor.setDate(cursor.getDate() + 1);
  }

  return results;
}

export const FREQUENCE_LABELS: Record<RecurrenceFrequency, string> = {
  DAILY: "Tous les jours",
  WEEKLY: "Toutes les semaines",
  MONTHLY: "Tous les mois",
};

export const JOURS_SEMAINE_LABELS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
