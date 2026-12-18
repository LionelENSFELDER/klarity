import { Box, Stack, Typography } from "@mui/material";
import { formatEuro } from "@/modules/contracts/calendar";
import type { Category } from "@/modules/categories/model";
import type { CategoryProviderFlow } from "@/modules/contracts/dashboard";
import StatCard, { statGridSx } from "@/components/ui/StatCard";
import { cardSx } from "@/components/ui/surface";
import SankeyChart from "./SankeyChart";

export interface DashboardData {
  contractCount: number;
  smoothedMonthly: number;
  /** Toutes les catégories de l'utilisateur, pour nommer et teinter. */
  categoryList: Category[];
  /** Flux catégorie → fournisseur, pour le Sankey. */
  flows: CategoryProviderFlow[];
}

export default function DashboardView({ data }: { data: DashboardData }) {
  const { contractCount, smoothedMonthly, categoryList, flows } = data;

  return (
    <Stack spacing={2.5} sx={{ pt: 2.5, pb: 5 }}>
      <Box component="section" aria-label="Indicateurs" sx={statGridSx}>
        <StatCard
          label="Coût mensuel lissé"
          value={formatEuro(round(smoothedMonthly))}
          note="Trimestriels et annuels ramenés au mois"
        />
        <StatCard
          label="Sur l'année"
          value={formatEuro(Math.round(smoothedMonthly * 12))}
          note="12 fois le coût lissé"
        />
      </Box>

      {contractCount === 0 ? (
        <Card title="Rien à afficher">
          <Typography sx={{ color: "text.secondary", fontSize: 14 }}>
            Ajoute un premier contrat : la vue d&apos;ensemble se construit
            entièrement à partir de tes contrats.
          </Typography>
        </Card>
      ) : (
        <Card
          title="Du coût mensuel aux fournisseurs"
          intro="Le coût mensuel lissé se répartit par catégorie, puis chaque catégorie par fournisseur. Survolez un flux pour son montant."
        >
          <SankeyChart flows={flows} categories={categoryList} />
        </Card>
      )}
    </Stack>
  );
}

const round = (n: number) => Math.round(n * 100) / 100;

function Card({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Box
      component="section"
      sx={{
        flex: 1,
        minWidth: 0,
        ...cardSx,
        p: { xs: 2.25, sm: 3 },
        overflow: "hidden",
      }}
    >
      <Box>
        <Typography component="h2" sx={{ fontWeight: 400, fontSize: 21, mb: 0.75 }}>
          {title}
        </Typography>
        {intro && (
          <Typography
            sx={{
              fontSize: 14,
              color: "text.secondary",
              lineHeight: 1.55,
              mb: 2.25,
              maxWidth: "70ch",
            }}
          >
            {intro}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}
