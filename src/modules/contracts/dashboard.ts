// Calculs de la vue d'ensemble. Fonctions pures, sans accès base ni DOM :
// le graphique reçoit des données déjà prêtes, et la logique se teste
// sans monter de composant.

import { monthlyCost, type CalendarContract } from "./calendar";
import type { Category } from "@/modules/categories/model";
import { findCategory } from "@/modules/categories/model";

export interface CategoryProviderFlow {
  category: string;
  provider: string;
  monthlyCost: number;
}

export const OTHER_PROVIDERS = "Autres fournisseurs";

/**
 * Flux catégorie → fournisseur en coût mensuel lissé, pour le diagramme de
 * Sankey. Au-delà de `maxProviders`, les plus légers sont regroupés : un
 * Sankey à vingt branches ne se lit plus. Les ponctuels (0 €/mois) sont exclus.
 * « EDF » et « edf » sont un seul fournisseur, nommé comme sa première saisie.
 */
export function getCategoryProviderFlows(
  contracts: CalendarContract[],
  categories: Category[],
  maxProviders: number,
): CategoryProviderFlow[] {
  const names = new Map<string, string>();
  const costed = contracts
    .map((c) => {
      const key = c.provider.trim().toLocaleLowerCase("fr");
      if (!names.has(key)) names.set(key, c.provider.trim());
      return { c, cost: monthlyCost(c), provider: names.get(key) as string };
    })
    .filter((x) => x.cost > 0);

  const byProvider = new Map<string, number>();
  for (const { provider, cost } of costed) {
    byProvider.set(provider, (byProvider.get(provider) ?? 0) + cost);
  }
  const ranked = [...byProvider.entries()].sort((a, b) => b[1] - a[1]);
  // Regrouper un seul fournisseur ne simplifie rien : on ne regroupe qu'à partir de deux.
  const kept = new Set(
    ranked.length > maxProviders + 1
      ? ranked.slice(0, maxProviders).map(([p]) => p)
      : ranked.map(([p]) => p),
  );

  const flows = new Map<string, CategoryProviderFlow>();
  for (const { c, cost, provider: name } of costed) {
    const category = findCategory(categories, c.category).slug;
    const provider = kept.has(name) ? name : OTHER_PROVIDERS;
    const key = `${category}\u0000${provider}`;
    const flow = flows.get(key) ?? { category, provider, monthlyCost: 0 };
    flow.monthlyCost += cost;
    flows.set(key, flow);
  }
  return [...flows.values()].sort((a, b) => b.monthlyCost - a.monthlyCost);
}

/** Contrats du plus cher au moins cher, ramenés au mois pour être comparables. */
export function getTopContracts(
  contracts: CalendarContract[],
): { contract: CalendarContract; monthlyCost: number }[] {
  return contracts
    .map((contract) => ({ contract, monthlyCost: monthlyCost(contract) }))
    .sort((a, b) => b.monthlyCost - a.monthlyCost);
}

/** Coût mensuel lissé de tout le portefeuille. */
export function getSmoothedMonthlyCost(contracts: CalendarContract[]): number {
  return contracts.reduce((sum, c) => sum + monthlyCost(c), 0);
}
