import { describe, it, expect } from "vitest";
import { DEFAULT_PARAMS, hrefWith, parseParams, shiftMonth } from "./params";

describe("parseParams", () => {
  it("applique les valeurs par défaut sur une URL nue", () => {
    expect(parseParams({})).toEqual(DEFAULT_PARAMS);
  });

  it("lit une vue connue et ignore les autres", () => {
    expect(parseParams({ vue: "calendrier" }).vue).toBe("calendrier");
    expect(parseParams({ vue: "liste" }).vue).toBe("liste");
    expect(parseParams({ vue: "grille" }).vue).toBeNull();
  });

  it("lit un mois AAAA-MM et rejette le reste", () => {
    expect(parseParams({ mois: "2026-11" }).mois).toEqual({ year: 2026, month: 10 });
    expect(parseParams({ mois: "2026-01" }).mois).toEqual({ year: 2026, month: 0 });
    for (const mois of ["2026-13", "2026-00", "2026-1", "abc", "1999-05", ""]) {
      expect(parseParams({ mois }).mois).toBeNull();
    }
  });

  it("ne garde que la première valeur d'un paramètre répété", () => {
    expect(parseParams({ vue: ["liste", "calendrier"] }).vue).toBe("liste");
  });
});

describe("shiftMonth", () => {
  it("passe d'une année à l'autre", () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
  });
});

describe("hrefWith", () => {
  it("omet les valeurs par défaut pour garder l'URL courte", () => {
    expect(hrefWith(DEFAULT_PARAMS, {})).toBe("/calendar");
  });

  it("change un paramètre en conservant l'autre", () => {
    const params = { ...DEFAULT_PARAMS, vue: "calendrier" as const };
    expect(hrefWith(params, { mois: { year: 2027, month: 0 } })).toBe(
      "/calendar?vue=calendrier&mois=2027-01",
    );
    expect(hrefWith({ vue: "calendrier", mois: { year: 2027, month: 0 } }, { vue: "liste" })).toBe(
      "/calendar?vue=liste&mois=2027-01",
    );
  });
});
