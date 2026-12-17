import { describe, it, expect } from "vitest";
import {
  OTHER_PROVIDERS,
  getCategoryProviderFlows,
  getSmoothedMonthlyCost,
  getTopContracts,
} from "./dashboard";
import type { CalendarContract } from "./calendar";
import type { Category } from "@/modules/categories/model";

const base: CalendarContract = {
  id: "c1",
  name: "Contrat",
  provider: "Fournisseur",
  contractNumber: null,
  category: "abonnement",
  amount: 10,
  frequency: "monthly",
  debitDay: 15,
  anchorMonth: null,
  startDate: null,
  renewalDate: null,
};
const make = (over: Partial<CalendarContract>): CalendarContract => ({
  ...base,
  ...over,
});

const categories: Category[] = [
  { id: "1", slug: "abonnement", label: "Abonnements", color: "#f472b6", position: 0 },
  { id: "2", slug: "energie", label: "Énergie", color: "#fbbf24", position: 1 },
];

describe("getTopContracts", () => {
  it("classe par coût ramené au mois, pas par montant brut", () => {
    // 1200 € par an pèse moins qu'un abonnement de 150 € par mois.
    const top = getTopContracts(
      [
        make({ id: "annuel", amount: 1200, frequency: "annual", anchorMonth: 0 }),
        make({ id: "mensuel", amount: 150 }),
      ],
    );
    expect(top.map((x) => x.contract.id)).toEqual(["mensuel", "annuel"]);
    expect(top[1].monthlyCost).toBe(100);
  });

});

describe("getSmoothedMonthlyCost", () => {
  it("ramène chaque fréquence au mois avant d'additionner", () => {
    const total = getSmoothedMonthlyCost([
      make({ amount: 100, frequency: "monthly" }),
      make({ amount: 90, frequency: "quarterly" }),
      make({ amount: 120, frequency: "annual" }),
      make({ amount: 500, frequency: "once" }),
    ]);
    expect(total).toBe(140); // 100 + 30 + 10 + 0
  });
});

describe("getCategoryProviderFlows", () => {
  it("cumule par couple catégorie-fournisseur, en coût lissé, sans les ponctuels", () => {
    const flows = getCategoryProviderFlows(
      [
        make({ id: "a", provider: "EDF", category: "energie", amount: 60 }),
        make({ id: "b", provider: "EDF", category: "energie", amount: 30 }),
        make({ id: "c", provider: "EDF", category: "abonnement", amount: 120, frequency: "annual", anchorMonth: 0 }),
        make({ id: "d", provider: "Billet", category: "abonnement", amount: 50, frequency: "once" }),
      ],
      categories,
      8,
    );
    expect(flows).toEqual([
      { category: "energie", provider: "EDF", monthlyCost: 90 },
      { category: "abonnement", provider: "EDF", monthlyCost: 10 },
    ]);
  });

  it("regroupe les fournisseurs les plus légers au-delà du maximum", () => {
    const contracts = ["A", "B", "C", "D"].map((p, i) =>
      make({ id: p, provider: p, amount: 40 - i * 10 }),
    );
    const providers = (max: number) =>
      getCategoryProviderFlows(contracts, categories, max).map((f) => f.provider);

    expect(providers(2)).toEqual(["A", "B", OTHER_PROVIDERS]);
    // Un seul fournisseur à regrouper : on le garde sous son nom.
    expect(providers(3)).toEqual(["A", "B", "C", "D"]);
  });

  it("ignore la casse : « EDF » et « edf » sont un seul fournisseur", () => {
    const flows = getCategoryProviderFlows(
      [
        make({ id: "a", provider: "EDF", category: "energie", amount: 60 }),
        make({ id: "b", provider: "edf ", category: "energie", amount: 30 }),
      ],
      categories,
      8,
    );
    expect(flows).toEqual([{ category: "energie", provider: "EDF", monthlyCost: 90 }]);
  });
});
