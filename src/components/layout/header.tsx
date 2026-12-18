import { getSession } from "@/lib/session";
import { AppBar, Box, Toolbar } from "@mui/material";
import { getCalendarContracts } from "@/modules/contracts/queries";
import { getCategories } from "@/modules/categories/queries";
import ContractSearch from "@/components/contracts/ContractSearch";
import { buildSidebarCounts, getUserInitials } from "@/modules/contracts/sidebar";
import UserMenu from "./UserMenu";
import MobileNav from "./MobileNav";
import Logo from "./Logo";

const Header = async () => {
  const session = await getSession();

  // Pas de session : pas de header (pages d'authentification).
  if (!session?.user?.id) {
    return null;
  }

  // Les mêmes données que le rail desktop, pour que le tiroir mobile soit
  // complet. `cache` les dédoublonne avec celles demandées par la page.
  const [contracts, categories] = await Promise.all([getCalendarContracts(), getCategories()]);
  const counts = buildSidebarCounts(contracts, new Date());

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        // Sur desktop le rail de gauche porte la marque, la navigation
        // et le profil : le header n'a plus de rôle.
        display: { xs: "flex", md: "none" },
        bgcolor: "background.default",
        color: "text.primary",
      }}
    >
      <Toolbar sx={{ gap: 1.5, px: 2 }}>
        <MobileNav counts={counts} user={session.user} />
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "center" }}>
          <Logo withName />
        </Box>
        <ContractSearch variant="icon" contracts={contracts} categories={categories} />
        <UserMenu user={session.user} userInitials={getUserInitials(session.user?.name)} />
      </Toolbar>
    </AppBar>
  );
};

export default Header;
