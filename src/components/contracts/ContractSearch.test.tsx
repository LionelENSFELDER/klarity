import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ContractSearch from "./ContractSearch";
import type { CalendarContract } from "@/modules/contracts/calendar";
import type { Category } from "@/modules/categories/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/modules/contracts/actions", () => ({
  CreateSubscription: vi.fn(),
  EditSubscription: vi.fn(),
  SetContractArchived: vi.fn(),
  DeleteContract: vi.fn(),
}));

const categories: Category[] = [
  { id: "1", slug: "energie", label: "Énergie", color: "#fbbf24", position: 0 },
];

const base: CalendarContract = {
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
const netflix: CalendarContract = { ...base, id: "c2", name: "Netflix", provider: "Netflix", contractNumber: null, clientNumber: null };

function setup() {
  const user = userEvent.setup();
  render(<ContractSearch variant="icon" contracts={[netflix, base]} categories={categories} />);
  return user;
}

describe("ContractSearch", () => {
  it("trouve un contrat par son numéro client et ouvre sa fiche", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Rechercher un contrat" }));
    await user.type(screen.getByRole("textbox", { name: "Rechercher un contrat" }), "600");

    expect(screen.queryByText("Netflix")).not.toBeInTheDocument();
    await user.click(screen.getByText("Électricité"));

    const fiche = await screen.findByRole("dialog", { name: "Électricité" });
    expect(within(fiche).getByText("AB-123")).toBeInTheDocument();
  });

  it("ouvre le premier résultat avec Entrée", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Rechercher un contrat" }));
    await user.type(screen.getByRole("textbox", { name: "Rechercher un contrat" }), "netf{Enter}");

    expect(await screen.findByRole("dialog", { name: "Netflix" })).toBeInTheDocument();
  });

  it("le dit quand rien ne correspond", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Rechercher un contrat" }));
    await user.type(screen.getByRole("textbox", { name: "Rechercher un contrat" }), "zzz");

    expect(screen.getByText("Aucun contrat ne correspond.")).toBeInTheDocument();
  });
});
