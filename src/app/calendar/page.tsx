import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getCalendarContracts } from "@/modules/contracts/queries";
import { getCategories } from "@/modules/categories/queries";
import { Box } from "@mui/material";
import AppSidebar from "@/components/layout/AppSidebar";
import { buildSidebarCounts } from "@/modules/contracts/sidebar";
import { CategoriesProvider } from "@/components/contracts/CategoriesProvider";
import EcheancesView from "@/components/echeances/EcheancesView";
import { parseParams } from "@/components/echeances/params";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const session = await getSession();
  if (!session?.user?.id) {
    redirect("/auth/signin?session=expiree");
  }

  const params = parseParams(await searchParams);

  const [contracts, categories] = await Promise.all([
    getCalendarContracts(),
    getCategories(),
  ]);

  const today = new Date();

  return (
    <CategoriesProvider categories={categories}>
      <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
        <AppSidebar counts={buildSidebarCounts(contracts, today)} user={session.user} contracts={contracts} categories={categories} />
        <EcheancesView
          contracts={contracts}
          categories={categories}
          params={params}
          todayISO={today.toISOString()}
        />
      </Box>
    </CategoriesProvider>
  );
}
