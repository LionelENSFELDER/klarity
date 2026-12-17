import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MobileNav from "./MobileNav";
import type { SidebarCounts } from "@/modules/contracts/sidebar";

vi.mock("next/navigation", () => ({
  usePathname: () => "/calendar",
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

const counts: SidebarCounts = { monthTotal: 742.58, monthPaid: 486.2 };

const user = { name: "John Doe", email: "test@klarity.dev", image: null };

async function openDrawer() {
  const result = render(<MobileNav counts={counts} user={user} />);
  // Le bouton est masqué au-delà de `md` ; la fenêtre de test fait 1024 px,
  // donc getByRole l'exclurait de l'arbre d'accessibilité.
  await userEvent.click(screen.getByLabelText("Ouvrir la navigation"));
  return result;
}

describe("MobileNav", () => {
  it("n'affiche rien avant ouverture", () => {
    render(<MobileNav counts={counts} user={user} />);
    expect(screen.queryByText("Échéances")).not.toBeInTheDocument();
  });

  it("mène aux trois pages et marque la page courante", async () => {
    await openDrawer();
    const nav = screen.getByRole("navigation");

    const echeances = within(nav).getByText("Échéances").closest("a");
    expect(echeances).toHaveAttribute("href", "/calendar");
    expect(echeances).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByText("Contrats").closest("a")).toHaveAttribute("href", "/contrats");
    expect(within(nav).getByText("Vue d'ensemble").closest("a")).toHaveAttribute(
      "href",
      "/tableau-de-bord",
    );
  });

  it("montre où en est le mois", async () => {
    await openDrawer();
    expect(screen.getByLabelText("Part du mois déjà prélevée")).toBeInTheDocument();
  });

  it("donne accès aux réglages, au profil et à la création", async () => {
    await openDrawer();
    const nav = screen.getByRole("navigation");

    expect(within(nav).getByText("Réglages")).toBeInTheDocument();
    expect(within(nav).getByText("John Doe")).toBeInTheDocument();
    expect(within(nav).getByText("test@klarity.dev")).toBeInTheDocument();
    expect(within(nav).getByText(/Nouveau contrat/)).toBeInTheDocument();
  });

  it("referme le tiroir après une navigation", async () => {
    await openDrawer();
    await userEvent.click(screen.getByText("Contrats"));

    // La fermeture est animée : l'entrée disparaît du flux accessible.
    await waitFor(() =>
      expect(screen.queryByRole("link", { name: /Contrats/ })).not.toBeInTheDocument(),
    );
  });
});
