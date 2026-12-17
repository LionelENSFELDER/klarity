// Données du rail de navigation, calculées côté serveur.
// Module volontairement non-client : les pages serveur l'importent.

import { getMonthDebits, type CalendarContract } from "./calendar";

export interface SidebarCounts {
  /** Total des prélèvements du mois en cours. */
  monthTotal: number;
  /** Part déjà prélevée : les jours avant aujourd'hui. */
  monthPaid: number;
}

export interface SidebarUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

export function buildSidebarCounts(
  contracts: CalendarContract[],
  today: Date,
): SidebarCounts {
  const days = [
    ...getMonthDebits(contracts, today.getFullYear(), today.getMonth()).values(),
  ];
  return {
    monthTotal: days.reduce((sum, d) => sum + d.total, 0),
    monthPaid: days
      .filter((d) => d.day < today.getDate())
      .reduce((sum, d) => sum + d.total, 0),
  };
}

/** Initiales affichées dans l'avatar quand l'utilisateur n'a pas de photo. */
export function getUserInitials(name?: string | null): string {
  return (
    name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase() || "??"
  );
}
