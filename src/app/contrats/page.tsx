import { redirect } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { getSession } from "@/lib/session";
import { getAllContracts, getCalendarContracts } from "@/modules/contracts/queries";
import { getCategories } from "@/modules/categories/queries";
import { buildSidebarCounts } from "@/modules/contracts/sidebar";
import AppSidebar from "@/components/layout/AppSidebar";
import ContractList from "@/components/contracts/ContractList";
import AddContractButton from "@/components/contracts/AddContractButton";
import { CategoriesProvider } from "@/components/contracts/CategoriesProvider";

export const dynamic = "force-dynamic";

export default async function ContratsPage() {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect("/auth/signin?session=expiree");
  }

  const [contracts, allContracts, categories] = await Promise.all([
    getCalendarContracts(),
    getAllContracts(),
    getCategories(),
  ]);

  return (
    <CategoriesProvider categories={categories}>
      <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
        <AppSidebar counts={buildSidebarCounts(contracts, new Date())} user={session.user} contracts={contracts} categories={categories} />
        <Box sx={{ flex: 1, minWidth: 0, overflowY: "auto" }}>
          <Box sx={{ px: { xs: 2, md: 3 }, pt: { xs: 1, md: 3 }, pb: 5, maxWidth: 1200 }}>
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="flex-end"
              flexWrap="wrap"
              gap={2}
              sx={{ mb: 2.5 }}
            >
              <Box>
                <Typography sx={{ color: "text.secondary", fontSize: 14 }}>
                  {contracts.length} contrat{contracts.length > 1 ? "s" : ""} actif{contracts.length > 1 ? "s" : ""}
                </Typography>
                <Typography
                  component="h1"
                  sx={{ fontWeight: 400, fontSize: { xs: 28, md: 32 }, letterSpacing: "-0.02em", mt: 0.25 }}
                >
                  Contrats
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
            <ContractList contracts={allContracts} categories={categories} />
          </Box>
        </Box>
      </Box>
    </CategoriesProvider>
  );
}
