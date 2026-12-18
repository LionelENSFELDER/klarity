import { describe, it, expect } from "vitest";
import { matchesSearch } from "./search";
import type { CalendarContract } from "./calendar";

const edf: CalendarContract = {
  id: "c1",
  name: "Électricité",
  provider: "EDF",
  contractNumber: "AB-123",
  clientNumber: "600123",
  category: "energie",
  amount: 65,
  frequency: "monthly",
  debitDay: 5,
  anchorMonth: null,
  startDate: null,
  renewalDate: null,
};

describe("matchesSearch", () => {
  it("trouve par nom sans tenir compte des accents ni de la casse", () => {
    expect(matchesSearch(edf, "electri")).toBe(true);
    expect(matchesSearch(edf, "ÉLEC")).toBe(true);
  });

  it("trouve par fournisseur, référence ou numéro client", () => {
    expect(matchesSearch(edf, "edf")).toBe(true);
    expect(matchesSearch(edf, "ab-12")).toBe(true);
    expect(matchesSearch(edf, "600123")).toBe(true);
  });

  it("laisse tout passer pour une recherche vide et rejette le reste", () => {
    expect(matchesSearch(edf, "  ")).toBe(true);
    expect(matchesSearch(edf, "netflix")).toBe(false);
    expect(matchesSearch({ ...edf, clientNumber: null }, "600")).toBe(false);
  });
});
