"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  ButtonBase,
  Dialog,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  TextField,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import type { CalendarContract } from "@/modules/contracts/calendar";
import { matchesSearch } from "@/modules/contracts/search";
import { findCategory, type Category } from "@/modules/categories/model";
import { CategoriesProvider } from "./CategoriesProvider";
import ContractAvatar from "./ContractAvatar";
import ContractDetailDialog from "./ContractDetailDialog";
import ContractFormDialog from "./ContractFormDialog";

interface ContractSearchProps {
  contracts: CalendarContract[];
  categories: Category[];
  /** « icon » dans l'en-tête mobile, « field » dans le rail desktop. */
  variant: "icon" | "field";
}

/**
 * Recherche disponible sur toutes les pages : on tape un nom, un fournisseur
 * ou une référence, et la fiche du contrat s'ouvre sans changer de page.
 */
export default function ContractSearch({ contracts, categories, variant }: ContractSearchProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<CalendarContract | null>(null);
  const [editing, setEditing] = useState<CalendarContract | null>(null);

  const results = contracts
    .filter((c) => matchesSearch(c, query))
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const show = (contract: CalendarContract) => {
    close();
    setViewing(contract);
  };

  return (
    <CategoriesProvider categories={categories}>
      {variant === "icon" ? (
        <IconButton aria-label="Rechercher un contrat" onClick={() => setOpen(true)}>
          <SearchIcon />
        </IconButton>
      ) : (
        <ButtonBase
          onClick={() => setOpen(true)}
          sx={{
            width: "100%",
            justifyContent: "flex-start",
            gap: 1,
            px: 1.5,
            minHeight: 44,
            borderRadius: 999,
            bgcolor: "background.paper",
            color: "text.secondary",
            fontSize: 14,
          }}
        >
          <SearchIcon sx={{ fontSize: 18 }} />
          Rechercher un contrat
        </ButtonBase>
      )}

      <Dialog
        open={open}
        onClose={close}
        fullWidth
        maxWidth="xs"
        aria-label="Rechercher un contrat"
        sx={{ "& .MuiDialog-container": { alignItems: "flex-start" } }}
        slotProps={{ paper: { sx: { borderRadius: 1, mt: { xs: 2, sm: 10 } } } }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <TextField
            autoFocus
            fullWidth
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) show(results[0]);
            }}
            placeholder="Nom, fournisseur, référence…"
            slotProps={{
              htmlInput: { "aria-label": "Rechercher un contrat" },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Box>
        {results.length === 0 ? (
          <Typography sx={{ px: 3, py: 2.5, color: "text.secondary", fontSize: 14 }}>
            {contracts.length === 0 ? "Aucun contrat pour l'instant." : "Aucun contrat ne correspond."}
          </Typography>
        ) : (
          <List sx={{ maxHeight: 420, overflowY: "auto", px: 1, pb: 1 }}>
            {results.map((c) => (
              <ListItemButton key={c.id} onClick={() => show(c)} sx={{ gap: 1.5, borderRadius: 1 }}>
                <ContractAvatar contract={c} category={findCategory(categories, c.category)} size={32} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }} noWrap>
                    {c.name}
                  </Typography>
                  <Typography sx={{ fontSize: 12, color: "text.secondary" }} noWrap>
                    {[c.provider !== c.name && c.provider, c.contractNumber].filter(Boolean).join(" · ")}
                  </Typography>
                </Box>
              </ListItemButton>
            ))}
          </List>
        )}
      </Dialog>

      <ContractDetailDialog
        contract={viewing}
        categories={categories}
        today={new Date()}
        onClose={() => setViewing(null)}
        onEdit={setEditing}
      />
      <ContractFormDialog
        open={editing !== null}
        mode="edit"
        contract={editing}
        onClose={() => {
          setEditing(null);
          router.refresh();
        }}
      />
    </CategoriesProvider>
  );
}
