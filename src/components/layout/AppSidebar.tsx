"use client";

import { Box } from "@mui/material";
import type { SidebarCounts, SidebarUser } from "@/modules/contracts/sidebar";
import type { CalendarContract } from "@/modules/contracts/calendar";
import type { Category } from "@/modules/categories/model";
import ContractSearch from "@/components/contracts/ContractSearch";
import NavContent from "./NavContent";

interface AppSidebarProps {
  counts: SidebarCounts;
  user: SidebarUser;
  /** Pour la recherche : le tiroir mobile a la sienne dans l'en-tête. */
  contracts: CalendarContract[];
  categories: Category[];
}

// Rail desktop : une enveloppe autour de NavContent, que le tiroir mobile
// rend à l'identique (voir MobileNav).
export default function AppSidebar({
  counts,
  user,
  contracts,
  categories,
}: AppSidebarProps) {
  return (
    <Box
      component="nav"
      aria-label="Navigation"
      sx={{
        // Posé sur le fond, sans panneau ni bordure : le contenu porte les cartes.
        width: 272,
        flex: "none",
        display: { xs: "none", md: "flex" },
        flexDirection: "column",
        minHeight: 0,
      }}
    >
      <NavContent
        counts={counts}
        user={user}
        search={<ContractSearch variant="field" contracts={contracts} categories={categories} />}
      />
    </Box>
  );
}
