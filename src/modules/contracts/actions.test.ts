import { describe, it, expect, vi, beforeEach } from "vitest";

const db = vi.hoisted(() => ({
  user: { findUnique: vi.fn() },
  contract: { create: vi.fn() },
}));
vi.mock("@/lib/db", () => ({ prisma: db }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next-auth/next", () => ({
  getServerSession: vi.fn(async () => ({ user: { id: "u1" } })),
}));

import { CreateSubscription } from "./actions";

function form(extra: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries({
    name: "EDF",
    category: "energie",
    amount: "60",
    frequency: "monthly",
    debitDay: "5",
    ...extra,
  })) {
    f.set(k, v);
  }
  return f;
}

const saved = () => db.contract.create.mock.calls[0][0].data;

beforeEach(() => {
  db.user.findUnique.mockResolvedValue({ id: "u1" });
});

describe("CreateSubscription – coordonnées", () => {
  it("enregistre téléphone, site et notes, et complète le site sans protocole", async () => {
    const result = await CreateSubscription(
      form({ clientNumber: " 600123 ", clientPhone: "+33 9 69 32 15 15", website: "edf.fr", notes: "Espace client : n° 123" }),
    );
    expect(result).toEqual({ success: true });
    expect(saved()).toMatchObject({
      clientNumber: "600123",
      clientPhone: "+33 9 69 32 15 15",
      website: "https://edf.fr",
      notes: "Espace client : n° 123",
    });
  });

  it("enregistre null pour les champs absents", async () => {
    await CreateSubscription(form({}));
    expect(saved()).toMatchObject({ clientNumber: null, clientPhone: null, website: null, notes: null });
  });

  it("refuse un numéro qui contient autre chose que des chiffres", async () => {
    expect(await CreateSubscription(form({ clientPhone: "appelle-moi" }))).toEqual({
      error: "Numéro de téléphone invalide",
    });
    expect(db.contract.create).not.toHaveBeenCalled();
  });

  it("refuse un site qui n'est pas une adresse http(s)", async () => {
    expect(await CreateSubscription(form({ website: "javascript:alert(1)" }))).toEqual({
      error: "Adresse du site invalide",
    });
    expect(db.contract.create).not.toHaveBeenCalled();
  });
});
