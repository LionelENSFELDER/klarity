"use client";

import Link from "next/link";
import { Box, Button, Stack, Typography } from "@mui/material";
import {
  getNextOccurrence,
  type CalendarContract,
} from "@/modules/contracts/calendar";
import AddContractButton from "@/components/contracts/AddContractButton";
import { DEFAULT_PARAMS, hrefWith } from "./params";

const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

const FREQUENCY_LABEL: Record<string, string> = {
  monthly: "mensuel",
  quarterly: "trimestriel",
  annual: "annuel",
  once: "ponctuel",
};

interface EmptyStateProps {
  contracts: CalendarContract[];
  /** Nombre de mois couverts par la liste. */
  horizon: number;
  today: Date;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <Stack alignItems="center" spacing={1} sx={{ py: 7, px: 1, textAlign: "center" }}>
      {children}
    </Stack>
  );
}

const titleSx = {
  fontWeight: 400,
  fontSize: 21,
} as const;

const textSx = {
  color: "text.secondary",
  fontSize: 14,
  maxWidth: "46ch",
  lineHeight: 1.55,
} as const;

/**
 * « Aucune échéance » et « aucun contrat » sont deux situations différentes :
 * un écran vide sans explication se lit comme une panne.
 */
export default function EmptyState({
  contracts,
  horizon,
  today,
}: EmptyStateProps) {
  // Premier lancement : c'est le seul écran qui explique à quoi sert l'app.
  if (contracts.length === 0) {
    return (
      <Shell>
        <Typography sx={{ ...titleSx, fontSize: 28, letterSpacing: "-0.02em" }}>Bienvenue sur Klarity</Typography>
        <Typography sx={textSx}>
          Ajoute tes abonnements et contrats : Klarity te montre ce qui sera
          prélevé, et quand. Commence par celui que tu paies le plus souvent,
          un téléphone ou une box par exemple.
        </Typography>
        <Stack component="ol" spacing={0.75} sx={{ ...textSx, textAlign: "left", pl: 2.5, m: 0, pt: 0.5 }}>
          <li>Nom, montant et jour de prélèvement suffisent.</li>
          <li>Les échéances apparaissent ici et dans le calendrier.</li>
          <li>Les catégories se renomment dans Réglages.</li>
        </Stack>
        <Box sx={{ pt: 1.5 }}>
          <AddContractButton variant="contained">
            ＋ Ajouter mon premier contrat
          </AddContractButton>
        </Box>
      </Shell>
    );
  }

  // Des contrats existent, mais aucune occurrence sur la période de la liste :
  // on dit quand tombe la prochaine plutôt que d'afficher le vide.
  const nexts = contracts
    .map((contract) => ({ contract, date: getNextOccurrence(contract, today) }))
    .filter((x): x is { contract: CalendarContract; date: Date } => x.date !== null)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  if (nexts.length > 0) {
    const { contract, date } = nexts[0];
    return (
      <Shell>
        <Typography sx={titleSx}>
          Rien sur les {horizon} prochains mois
        </Typography>
        <Typography sx={textSx}>
          {contracts.length} contrat{contracts.length > 1 ? "s" : ""} enregistré{contracts.length > 1 ? "s" : ""}, mais la
          prochaine échéance ({contract.name},{" "}
          {FREQUENCY_LABEL[contract.frequency] ?? contract.frequency}) tombe en{" "}
          {MONTHS[date.getMonth()]} {date.getFullYear()}.
        </Typography>
        <Box sx={{ pt: 1 }}>
          <Button
            component={Link}
            href={hrefWith(DEFAULT_PARAMS, {
              vue: "calendrier",
              mois: { year: date.getFullYear(), month: date.getMonth() },
            })}
            variant="outlined"
            size="small"
          >
            Voir dans le calendrier
          </Button>
        </Box>
      </Shell>
    );
  }

  return (
    <Shell>
      <Typography sx={titleSx}>Plus aucune échéance à venir</Typography>
      <Typography sx={textSx}>
        Tes contrats sont des prélèvements uniques déjà passés.
      </Typography>
    </Shell>
  );
}
