import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ContractList from "./ContractList";
import { NotifyProvider } from "@/components/providers/NotifyProvider";
import {
  DeleteContract,
  SetContractArchived,
} from "@/modules/contracts/actions";
import type { ManagedContract } from "@/modules/contracts/queries";
import type { Category } from "@/modules/categories/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => "/contrats",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/modules/contracts/actions", () => ({
  DeleteContract: vi.fn(),
  SetContractArchived: vi.fn(),
  CreateSubscription: vi.fn(),
  EditSubscription: vi.fn(),
}));

const categories: Category[] = [
  { id: "1", slug: "abonnement", label: "Abonnement", color: "#f472b6", position: 0 },
  { id: "2", slug: "energie", label: "Énergie", color: "#fbbf24", position: 1 },
];

const base: ManagedContract = {
  id: "c1",
  name: "Netflix Famille",
  provider: "Netflix",
  contractNumber: null,
  category: "abonnement",
  amount: 20,
  frequency: "monthly",
  debitDay: 15,
  anchorMonth: null,
  startDate: null,
  renewalDate: null,
  status: "active",
  createdAt: new Date(2026, 0, 1).toISOString(),
};

const make = (over: Partial<ManagedContract>): ManagedContract => ({
  ...base,
  ...over,
});

const edf = make({
  id: "c2",
  name: "EDF Électricité",
  provider: "EDF",
  category: "energie",
  amount: 65,
});
const archived = make({
  id: "c3",
  name: "Ancien forfait",
  provider: "Orange",
  amount: 12,
  status: "archived",
});

function renderList(contracts: ManagedContract[]) {
  return render(
    <NotifyProvider>
      <ContractList contracts={contracts} categories={categories} />
    </NotifyProvider>,
  );
}

describe("ContractList – liste", () => {
  beforeEach(() => {
    vi.mocked(DeleteContract).mockReset();
    vi.mocked(SetContractArchived).mockReset();
  });

  it("affiche les contrats actifs avec leur catégorie et leur montant", () => {
    renderList([base, edf]);

    expect(screen.getByText("Netflix Famille")).toBeInTheDocument();
    expect(screen.getByText("EDF Électricité")).toBeInTheDocument();
    expect(screen.getByText("20 €")).toBeInTheDocument();
    expect(screen.getByText(/Netflix · Abonnement · Mensuel/)).toBeInTheDocument();
  });

  it("affiche le coût sur un an des mensuels et trimestriels, et le total annuel", () => {
    const trimestriel = make({ id: "t", name: "Eau", provider: "Veolia", amount: 45, frequency: "quarterly", anchorMonth: 0 });
    const annuel = make({ id: "y", name: "Assurance", provider: "Maif", amount: 300, frequency: "annual", anchorMonth: 0 });
    renderList([base, trimestriel, annuel]);

    // Le mobile et le desktop ont chacun leur emplacement : deux occurrences.
    expect(screen.getAllByText(/^240 €\/an$/).length).toBeGreaterThan(0); // 20 € × 12
    expect(screen.getAllByText(/^180 €\/an$/).length).toBeGreaterThan(0); // 45 € × 4
    // Un annuel n'affiche pas son coût annuel : c'est déjà son montant.
    expect(screen.queryByText(/3\s600 €\/an/)).toBeNull();
    // Total : (20 + 15 + 25) €/mois = 60 €/mois = 720 €/an.
    expect(screen.getByText(/60 €\/mois · 720 €\/an en actifs/)).toBeInTheDocument();
  });

  it("masque les contrats archivés par défaut et les retrouve par le filtre", async () => {
    const user = userEvent.setup();
    renderList([base, archived]);

    expect(screen.queryByText("Ancien forfait")).not.toBeInTheDocument();
    // Un contrat archivé ne doit pas disparaître sans explication.
    expect(screen.getByText(/1 contrat archivé/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Archivés/ }));

    expect(screen.getByText("Ancien forfait")).toBeInTheDocument();
    expect(screen.queryByText("Netflix Famille")).not.toBeInTheDocument();
  });

  it("ouvre la fiche au clic sur un contrat actif, puis l'édition depuis la fiche", async () => {
    const user = userEvent.setup();
    renderList([base]);

    await user.click(screen.getByText("Netflix Famille"));
    const fiche = await screen.findByRole("dialog");
    expect(within(fiche).getByRole("heading", { name: "Netflix Famille" })).toBeInTheDocument();

    await user.click(within(fiche).getByRole("button", { name: "Modifier" }));
    const form = await screen.findByRole("dialog", { name: /Modifier le contrat/ });
    expect(within(form).getByDisplayValue("Netflix Famille")).toBeInTheDocument();
  });

  it("filtre sur le nom comme sur le fournisseur", async () => {
    const user = userEvent.setup();
    renderList([base, edf]);

    await user.type(
      screen.getByPlaceholderText(/Rechercher un contrat/),
      "edf",
    );

    expect(screen.getByText("EDF Électricité")).toBeInTheDocument();
    expect(screen.queryByText("Netflix Famille")).not.toBeInTheDocument();
  });

  // Trois contrats dont l'ordre d'ENTRÉE, l'ordre par MONTANT BRUT, l'ordre
  // par COÛT MENSUEL et l'ordre par NOM diffèrent tous. Sans ça, un tri
  // neutralisé ou un tri au montant brut passerait les tests.
  const zenith = make({ id: "z", name: "Zénith Assurance", provider: "Zénith", amount: 1200, frequency: "annual", anchorMonth: 0 });
  const alpha = make({ id: "a", name: "Alpha Mobile", provider: "Alpha", amount: 300 });
  const milieu = make({ id: "m", name: "Milieu Énergie", provider: "Milieu", amount: 50 });
  const entree = [zenith, alpha, milieu]; // ordre d'entrée volontairement quelconque
  const titres = () =>
    screen
      .getAllByTitle(/Zénith Assurance|Alpha Mobile|Milieu Énergie/)
      .map((n) => n.textContent);

  it("trie par coût mensuel décroissant par défaut", () => {
    renderList(entree);
    expect(titres()).toEqual([
      "Alpha Mobile", // 300
      "Zénith Assurance", // 1 200 €/an = 100 €/mois
      "Milieu Énergie", // 50
    ]);
  });

  it("reclasse alphabétiquement quand on trie par nom", async () => {
    const user = userEvent.setup();
    renderList(entree);

    await user.click(screen.getByLabelText("Trier par"));
    await user.click(screen.getByRole("option", { name: "Nom" }));

    expect(titres()).toEqual([
      "Alpha Mobile",
      "Milieu Énergie",
      "Zénith Assurance",
    ]);
  });
});

describe("ContractList – actions", () => {
  beforeEach(() => {
    vi.mocked(DeleteContract).mockReset();
    vi.mocked(SetContractArchived).mockReset();
  });

  it("archive un contrat actif", async () => {
    const user = userEvent.setup();
    vi.mocked(SetContractArchived).mockResolvedValue({ success: true });
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Archiver Netflix Famille" }));

    expect(SetContractArchived).toHaveBeenCalledWith("c1", true);
  });

  it("restaure un contrat archivé", async () => {
    const user = userEvent.setup();
    vi.mocked(SetContractArchived).mockResolvedValue({ success: true });
    renderList([archived]);

    await user.click(screen.getByRole("button", { name: /Archivés/ }));
    await user.click(screen.getByRole("button", { name: "Restaurer Ancien forfait" }));

    expect(SetContractArchived).toHaveBeenCalledWith("c3", false);
  });

  it("demande confirmation avant de supprimer et propose d'archiver", async () => {
    const user = userEvent.setup();
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Supprimer Netflix Famille" }));

    expect(screen.getByText(/Supprimer «/)).toBeInTheDocument();
    expect(screen.getByText(/La suppression est définitive/)).toBeInTheDocument();
    // Une porte de sortie moins radicale pour un contrat encore actif.
    expect(
      screen.getByRole("button", { name: "Archiver à la place" }),
    ).toBeInTheDocument();
    expect(DeleteContract).not.toHaveBeenCalled();
  });

  it("ne supprime qu'après confirmation explicite", async () => {
    const user = userEvent.setup();
    vi.mocked(DeleteContract).mockResolvedValue({ success: true });
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Supprimer Netflix Famille" }));
    await user.click(
      screen.getByRole("button", { name: "Supprimer définitivement" }),
    );

    expect(DeleteContract).toHaveBeenCalledWith("c1");
  });

  it("referme la confirmation sur Annuler sans rien supprimer", async () => {
    const user = userEvent.setup();
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Supprimer Netflix Famille" }));
    await user.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByText(/La suppression est définitive/)).not.toBeInTheDocument();
    expect(DeleteContract).not.toHaveBeenCalled();
  });

  it("affiche l'erreur renvoyée par l'action", async () => {
    const user = userEvent.setup();
    vi.mocked(SetContractArchived).mockResolvedValue({
      error: "Contrat non trouvé.",
    });
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Archiver Netflix Famille" }));

    expect(await screen.findByText("Contrat non trouvé.")).toBeInTheDocument();
  });

  it("confirme l'archivage et permet de l'annuler", async () => {
    const user = userEvent.setup();
    vi.mocked(SetContractArchived).mockResolvedValue({ success: true });
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Archiver Netflix Famille" }));
    expect(await screen.findByText("« Netflix Famille » archivé")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(SetContractArchived).toHaveBeenLastCalledWith("c1", false);
    expect(await screen.findByText("« Netflix Famille » restauré")).toBeInTheDocument();
  });

  it("affiche un message quand l'action lève (session expirée)", async () => {
    const user = userEvent.setup();
    vi.mocked(SetContractArchived).mockRejectedValue(new Error("Non autorisé"));
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Archiver Netflix Famille" }));

    expect(await screen.findByText(/L'action n'a pas abouti/)).toBeInTheDocument();
  });

  it("ouvre la popup d'édition sur Modifier", async () => {
    const user = userEvent.setup();
    renderList([base]);

    await user.click(screen.getByRole("button", { name: "Modifier Netflix Famille" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Modifier le contrat")).toBeInTheDocument();
    expect(within(dialog).getByDisplayValue("Netflix Famille")).toBeInTheDocument();
  });
});

describe("ContractList – états vides", () => {
  it("distingue l'absence de contrat de l'absence de résultat", async () => {
    const user = userEvent.setup();
    const { unmount } = renderList([]);
    expect(screen.getByText("Aucun contrat")).toBeInTheDocument();
    unmount();

    renderList([base]);
    await user.type(
      screen.getByPlaceholderText(/Rechercher un contrat/),
      "introuvable",
    );
    expect(screen.getByText("Aucun résultat")).toBeInTheDocument();
  });
});
