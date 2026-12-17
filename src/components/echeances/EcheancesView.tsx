"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  Stack,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ViewListIcon from "@mui/icons-material/ViewList";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AddIcon from "@mui/icons-material/Add";
import {
  formatEuro,
  getUpcomingDebits,
  groupByDay,
  groupByMonth,
  relativeDay,
  type CalendarContract,
} from "@/modules/contracts/calendar";
import type { Category } from "@/modules/categories/model";
import { hrefWith, shiftMonth, type EcheancesParams } from "./params";
import ContractFormDialog from "@/components/contracts/ContractFormDialog";
import ContractDetailDialog from "@/components/contracts/ContractDetailDialog";
import AddContractButton from "@/components/contracts/AddContractButton";
import { cardSx, scrollBoxSx } from "@/components/ui/surface";
import DebitRow from "./DebitRow";
import EmptyState from "./EmptyState";
import MonthGrid from "./MonthGrid";

const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

/** Période couverte par la liste « À venir ». */
const LIST_MONTHS = 3;

interface EcheancesViewProps {
  contracts: CalendarContract[];
  categories: Category[];
  params: EcheancesParams;
  /** Date du rendu, passée par le serveur pour rester stable à l'hydratation. */
  todayISO: string;
}

const DAY_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const euro = (n: number) => formatEuro(Math.round(n * 100) / 100);

/** Une vue choisie s'affiche partout ; sans choix, le CSS décide selon l'écran. */
function displayFor(view: EcheancesParams["vue"], self: "liste" | "calendrier") {
  if (view) return view === self ? "flex" : "none";
  return self === "liste" ? { xs: "flex", md: "none" } : { xs: "none", md: "flex" };
}

const sectionSx = {
  flexDirection: "column",
  flex: { md: "1 1 0" },
  minHeight: { md: 420 },
} as const;

export default function EcheancesView({
  contracts,
  categories,
  params,
  todayISO,
}: EcheancesViewProps) {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [viewing, setViewing] = useState<CalendarContract | null>(null);
  const [editing, setEditing] = useState<CalendarContract | null>(null);
  const today = new Date(todayISO);

  const shown = params.mois ?? { year: today.getFullYear(), month: today.getMonth() };
  const occurrences = getUpcomingDebits(contracts, today, LIST_MONTHS);
  const total = occurrences.reduce((s, o) => s + o.contract.amount, 0);
  // Ne sert qu'à surligner le bouton : le contenu, lui, suit le CSS sans attendre l'hydratation.
  const view = params.vue ?? (isMobile ? "liste" : "calendrier");

  return (
    // À partir de md l'écran tient dans la fenêtre : la page ne défile pas,
    // chaque boîte (liste, calendrier) défile seule. Sur mobile, la page
    // défile normalement : des défilements imbriqués gênent au doigt.
    <Box
      sx={{
        minWidth: 0,
        flex: 1,
        minHeight: 0,
        // Filet : sur un écran trop bas, la page redéfile plutôt que d'écraser la liste.
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Stack
        spacing={{ xs: 2, md: 2.5 }}
        sx={{
          px: { xs: 2, md: 3 },
          pt: { xs: 1, md: 3 },
          pb: { xs: 5, md: 3 },
          flex: { md: 1 },
          minHeight: 0,
          "& > *": { flexShrink: 0 },
        }}
      >
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="flex-end"
          flexWrap="wrap"
          gap={2}
        >
          <Typography
            component="h1"
            sx={{ fontWeight: 400, fontSize: { xs: 28, md: 32 }, letterSpacing: "-0.02em" }}
          >
            Échéances
          </Typography>

          <Stack direction="row" alignItems="center" spacing={1.25} flexWrap="wrap" useFlexGap>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={view}
              aria-label="Affichage"
              sx={{ height: 48, bgcolor: "rgba(0 0 0 / 0.05)", ".dark &": { bgcolor: "action.hover" } }}
            >
              <ToggleButton value="calendrier" component={Link} href={hrefWith(params, { vue: "calendrier" })}>
                <CalendarMonthIcon sx={{ fontSize: 17 }} />
                Calendrier
              </ToggleButton>
              <ToggleButton value="liste" component={Link} href={hrefWith(params, { vue: "liste" })}>
                <ViewListIcon sx={{ fontSize: 17 }} />
                À venir
              </ToggleButton>
            </ToggleButtonGroup>
            <AddContractButton
              variant="contained"
              startIcon={<AddIcon />}
              sx={{ minHeight: 48, px: 2.5, fontSize: 15 }}
            >
              Nouveau contrat
            </AddContractButton>
          </Stack>
        </Stack>

        {contracts.length === 0 ? (
          // Premier lancement : l'accueil passe avant un calendrier vide.
          <Box sx={cardSx}>
            <EmptyState contracts={contracts} horizon={LIST_MONTHS} today={today} />
          </Box>
        ) : (
          <>
            {params.vue !== "liste" && (
              <Box sx={{ ...sectionSx, display: displayFor(params.vue, "calendrier") }}>
                <MonthGrid
                  // Changer de mois réinitialise le jour sélectionné.
                  key={`${shown.year}-${shown.month}`}
                  contracts={contracts}
                  categories={categories}
                  year={shown.year}
                  month={shown.month}
                  today={today}
                  prevHref={hrefWith(params, { mois: shiftMonth(shown, -1) })}
                  nextHref={hrefWith(params, { mois: shiftMonth(shown, 1) })}
                  onSelect={setViewing}
                />
              </Box>
            )}

            {params.vue !== "calendrier" && (
              <Box
                component="section"
                aria-label="Échéances à venir"
                sx={{
                  ...sectionSx,
                  ...cardSx,
                  display: displayFor(params.vue, "liste"),
                  overflow: "hidden",
                }}
              >
                {/* Les lignes défilent ; le pied reste en place. */}
                <Box
                  tabIndex={0}
                  aria-label="Liste des échéances"
                  sx={{ ...scrollBoxSx, flex: 1, pb: 1 }}
                >
                  {occurrences.length === 0 ? (
                    <EmptyState contracts={contracts} horizon={LIST_MONTHS} today={today} />
                  ) : (
                    groupByMonth(occurrences).map((group) => (
                      <Box key={`${group.year}-${group.month}`}>
                        <MonthHeading
                          label={`${MONTHS[group.month]} ${group.year}`}
                          right={euro(group.total)}
                        />
                        {groupByDay(group.items).map((day) => (
                          <Box key={day.date.toDateString()}>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              sx={{
                                px: { xs: 1.5, sm: 2.5 },
                                py: 1.25,
                                borderTop: 1,
                                borderColor: "divider",
                              }}
                            >
                              {/* En-tête de groupe : point, jour, quand. */}
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Box sx={{ width: 7, height: 7, borderRadius: "50%", bgcolor: "success.main" }} />
                                <Typography sx={{ fontWeight: 500, fontSize: 14 }}>
                                  {cap(DAY_FORMAT.format(day.date))}
                                </Typography>
                                <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
                                  {relativeDay(day.date, today)}
                                </Typography>
                              </Stack>
                              <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
                                {euro(day.total)}
                              </Typography>
                            </Stack>
                            {day.items.map((o, i) => (
                              <DebitRow
                                key={`${o.contract.id}-${i}`}
                                occurrence={o}
                                categories={categories}
                                onOpen={setViewing}
                              />
                            ))}
                          </Box>
                        ))}
                      </Box>
                    ))
                  )}
                </Box>

                {occurrences.length > 0 && (
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    sx={{ flex: "none", px: { xs: 1.5, sm: 2.5 }, py: 1.5, borderTop: 1, borderColor: "divider" }}
                  >
                    <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
                      {occurrences.length} échéance{occurrences.length > 1 ? "s" : ""}
                    </Typography>
                    <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
                      {euro(total)} sur {LIST_MONTHS} mois
                    </Typography>
                  </Stack>
                )}
              </Box>
            )}
          </>
        )}
      </Stack>

      <ContractDetailDialog
        contract={viewing}
        categories={categories}
        today={today}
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
    </Box>
  );
}

function MonthHeading({ label, right }: { label: string; right: string }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{
        px: { xs: 1.5, sm: 2.5 },
        pt: 2.5,
        pb: 1.5,
        // Reste visible pendant le défilement de la liste.
        position: "sticky",
        top: 0,
        zIndex: 1,
        bgcolor: "background.paper",
      }}
    >
      <Typography component="h2" sx={{ fontSize: 21, fontWeight: 400 }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: 15, color: "text.secondary" }}>{right}</Typography>
    </Stack>
  );
}
