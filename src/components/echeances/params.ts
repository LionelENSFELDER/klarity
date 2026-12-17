// Paramètres d'URL de l'écran d'échéances.
//
// Ce module n'est volontairement PAS "use client" : la page serveur lit les
// searchParams et la vue cliente les consomme.

export type ViewId = "liste" | "calendrier";

export interface MonthRef {
  year: number;
  /** 0 à 11, comme Date. */
  month: number;
}

export interface EcheancesParams {
  /** Absente : calendrier sur grand écran, liste sur mobile. */
  vue: ViewId | null;
  /** Mois affiché par le calendrier ; absent : le mois en cours. */
  mois: MonthRef | null;
}

export const DEFAULT_PARAMS: EcheancesParams = { vue: null, mois: null };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** « 2026-11 » → { year: 2026, month: 10 }. Tout le reste → null. */
function parseMonth(raw: string | undefined): MonthRef | null {
  const m = raw?.match(/^(\d{4})-(\d{2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  if (year < 2000 || year > 2100 || month < 0 || month > 11) return null;
  return { year, month };
}

const formatMonth = ({ year, month }: MonthRef) =>
  `${year}-${String(month + 1).padStart(2, "0")}`;

/** Le mois d'à côté, en passant d'une année à l'autre. */
export function shiftMonth({ year, month }: MonthRef, delta: number): MonthRef {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** Tout paramètre inconnu retombe sur la valeur par défaut. */
export function parseParams(
  raw: Record<string, string | string[] | undefined>,
): EcheancesParams {
  const vue = one(raw.vue);
  return {
    vue: vue === "liste" || vue === "calendrier" ? vue : null,
    mois: parseMonth(one(raw.mois)),
  };
}

/** Change un paramètre en conservant l'autre. */
export function hrefWith(
  params: EcheancesParams,
  patch: Partial<EcheancesParams>,
): string {
  const next = { ...params, ...patch };
  const q = new URLSearchParams();
  if (next.vue) q.set("vue", next.vue);
  if (next.mois) q.set("mois", formatMonth(next.mois));
  const s = q.toString();
  return s ? `/calendar?${s}` : "/calendar";
}
