import { redirect } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { getSession } from "@/lib/session";
import { getCalendarContracts } from "@/modules/contracts/queries";
import { getCategories } from "@/modules/categories/queries";
import { buildSidebarCounts } from "@/modules/contracts/sidebar";
import {
  getCategoryProviderFlows,
  getSmoothedMonthlyCost,
  getTopContracts,
} from "@/modules/contracts/dashboard";
import AppSidebar from "@/components/layout/AppSidebar";
import DashboardView from "@/components/dashboard/DashboardView";
import AddContractButton from "@/components/contracts/AddContractButton";
import { CategoriesProvider } from "@/components/contracts/CategoriesProvider";

export const dynamic = "force-dynamic";

/** Au-delà, les fournisseurs les plus légers sont regroupés dans le Sankey. */
const SANKEY_PROVIDERS = 8;

export default async function TableauDeBordPage() {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect("/auth/signin?session=expiree");
  }

  const [contracts, categories] = await Promise.all([
    getCalendarContracts(),
    getCategories(),
  ]);

  const counts = buildSidebarCounts(contracts, new Date());

  // Tout est calculé ici : la vue ne reçoit que des données prêtes à tracer.
  const data = {
    contractCount: contracts.length,
    smoothedMonthly: getSmoothedMonthlyCost(contracts),
    top: getTopContracts(contracts),
    categoryList: categories,
    flows: getCategoryProviderFlows(contracts, categories, SANKEY_PROVIDERS),
  };

  return (
    <CategoriesProvider categories={categories}>
      <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
        <AppSidebar counts={counts} user={session.user} />
        <Box sx={{ flex: 1, minWidth: 0, overflowY: "auto" }}>
          <Box sx={{ px: { xs: 2, md: 3 }, pt: { xs: 1, md: 3 }, maxWidth: 1440 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-end"
              flexWrap="wrap"
              gap={2}
            >
              <Box>
                <Typography sx={{ color: "text.secondary", fontSize: 14 }}>
                  {contracts.length} contrat{contracts.length > 1 ? "s" : ""} actif{contracts.length > 1 ? "s" : ""}
                </Typography>
                <Typography
                  component="h1"
                  sx={{ fontWeight: 400, fontSize: { xs: 28, md: 32 }, letterSpacing: "-0.02em", mt: 0.25 }}
                >
                  Vue d&apos;ensemble
                </Typography>
              </Box>
              <AddContractButton
                variant="contained"
                startIcon={<AddIcon />}
                sx={{ minHeight: 48, px: 2.5, fontSize: 15 }}
              >
                Nouveau contrat
              </AddContractButton>
            </Stack>
            <DashboardView data={data} />
          </Box>
        </Box>
      </Box>
    </CategoriesProvider>
  );
}
