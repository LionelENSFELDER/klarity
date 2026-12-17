import { Box, Stack, Typography } from "@mui/material";
import { formatEuro, type CalendarContract } from "@/modules/contracts/calendar";
import { getFrequencyLabel } from "@/modules/contracts/categories";
import { findCategory, type Category } from "@/modules/categories/model";
import type { CategoryProviderFlow } from "@/modules/contracts/dashboard";
import ContractAvatar from "@/components/contracts/ContractAvatar";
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
  /** Contrats du plus cher au moins cher, ramenés au mois. */
  top: { contract: CalendarContract; monthlyCost: number }[];
}

export default function DashboardView({ data }: { data: DashboardData }) {
  const { contractCount, smoothedMonthly, categoryList, flows, top } = data;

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
        <>
          <Card
            title="Du coût mensuel aux fournisseurs"
            intro="Le coût mensuel lissé se répartit par catégorie, puis chaque catégorie par fournisseur. Survolez un flux pour son montant."
          >
            <SankeyChart flows={flows} categories={categoryList} />
          </Card>
          <TopTable top={top} total={smoothedMonthly} categories={categoryList} />
        </>
      )}
    </Stack>
  );
}

const round = (n: number) => Math.round(n * 100) / 100;

function Card({
  title,
  intro,
  children,
  flush,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  /** Contenu bord à bord (tableau) : pas de marge intérieure autour. */
  flush?: boolean;
}) {
  return (
    <Box
      component="section"
      sx={{
        flex: 1,
        minWidth: 0,
        ...cardSx,
        p: flush ? 0 : { xs: 2.25, sm: 3 },
        overflow: "hidden",
      }}
    >
      <Box sx={{ p: flush ? { xs: 2.25, sm: 3 } : 0, pb: flush ? 1.5 : 0 }}>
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

// ---------- Du plus cher au moins cher : un tableau ----------
function TopTable({
  top,
  total,
  categories,
}: {
  top: { contract: CalendarContract; monthlyCost: number }[];
  total: number;
  categories: Category[];
}) {
  const share = total > 0 ? Math.round(((top[0]?.monthlyCost ?? 0) / total) * 100) : 0;
  const thSx = {
    px: 1.5,
    py: 1.25,
    fontSize: 12,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "text.secondary",
    textAlign: "left",
  } as const;

  return (
    <Card
      flush
      title="Du plus cher au moins cher"
      intro={
        <>
          Chaque contrat est ramené au mois pour comparer un abonnement à une
          assurance annuelle.
          {share > 0 && ` ${top[0].contract.name} pèse à lui seul ${share} % du coût mensuel.`}
        </>
      }
    >
      <Box sx={{ overflowX: "auto" }}>
        <Box
          component="table"
          sx={{ width: "100%", minWidth: 640, borderCollapse: "collapse" }}
        >
          <Box component="thead" sx={{ bgcolor: "background.default" }}>
            <tr>
              <Box
                component="th"
                scope="col"
                sx={{ ...thSx, pl: { xs: 2, sm: 2.75 } }}
              >
                Contrat
              </Box>
              <Box component="th" scope="col" sx={thSx}>
                Catégorie
              </Box>
              <Box component="th" scope="col" sx={thSx}>
                Fréquence
              </Box>
              <Box
                component="th"
                scope="col"
                sx={{ ...thSx, textAlign: "right" }}
              >
                Montant
              </Box>
              <Box
                component="th"
                scope="col"
                sx={{ ...thSx, textAlign: "right", pr: { xs: 2, sm: 2.75 } }}
              >
                Par mois
              </Box>
            </tr>
          </Box>
          <tbody>
            {top.map((t) => {
              const category = findCategory(categories, t.contract.category);
              return (
                <Box
                  component="tr"
                  key={t.contract.id}
                  sx={{ borderTop: 1, borderColor: "divider" }}
                >
                  <Box
                    component="td"
                    sx={{ px: 1.5, py: 1.5, pl: { xs: 2, sm: 2.75 } }}
                  >
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <ContractAvatar
                        contract={t.contract}
                        category={category}
                        size={34}
                      />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                          {t.contract.name}
                        </Typography>
                        <Typography
                          sx={{ fontSize: 12, color: "text.secondary" }}
                        >
                          {t.contract.provider}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                  <Box component="td" sx={{ px: 1.5 }}>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 0.75,
                        fontSize: 12,
                        px: 1.25,
                        py: 0.5,
                        borderRadius: 1,
                        bgcolor: "action.hover",
                      }}
                    >
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: 0.5,
                          bgcolor: category.color,
                        }}
                      />
                      {category.label}
                    </Box>
                  </Box>
                  <Box
                    component="td"
                    sx={{ px: 1.5, fontSize: 14, color: "text.secondary" }}
                  >
                    {getFrequencyLabel(t.contract.frequency)}
                  </Box>
                  <Box
                    component="td"
                    sx={{ px: 1.5, fontSize: 14, textAlign: "right" }}
                  >
                    {formatEuro(t.contract.amount)}
                  </Box>
                  <Box
                    component="td"
                    sx={{
                      px: 1.5,
                      pr: { xs: 2, sm: 2.75 },
                      fontSize: 14,
                      fontWeight: 500,
                      textAlign: "right",
                    }}
                  >
                    {formatEuro(round(t.monthlyCost))}
                  </Box>
                </Box>
              );
            })}
          </tbody>
        </Box>
      </Box>
    </Card>
  );
}
