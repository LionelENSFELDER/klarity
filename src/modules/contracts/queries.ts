import { cache } from "react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import type { CalendarContract } from "./calendar";

/**
 * Contrats actifs formatés pour la vue calendrier.
 * `cache` dédoublonne l'appel dans une même requête : le header et la page
 * ont tous deux besoin de cette liste.
 */
export const getCalendarContracts = cache(async (): Promise<CalendarContract[]> => {
  const session = await getSession();
  if (!session?.user?.id) return [];

  const contracts = await prisma.contract.findMany({
    where: { userId: session.user.id, status: "active" },
    orderBy: { amount: "desc" },
  });

  return contracts.map((c) => ({
    id: c.id,
    name: c.name,
    provider: c.provider,
    contractNumber: c.contractNumber,
    category: c.category,
    amount: c.amount,
    frequency: c.frequency,
    debitDay: c.debitDay,
    anchorMonth: c.anchorMonth,
    startDate: c.startDate?.toISOString() ?? null,
    renewalDate: c.renewalDate?.toISOString() ?? null,
    clientNumber: c.clientNumber,
    clientPhone: c.clientPhone,
    website: c.website,
    notes: c.notes,
  }));
});

/**
 * Contrat enrichi pour la page de gestion : le statut et la date de création
 * ne servent qu'ici, la vue calendrier n'en a pas besoin.
 */
export interface ManagedContract extends CalendarContract {
  status: string;
  createdAt: string;
}

/**
 * Tous les contrats, archivés compris.
 *
 * Les autres requêtes filtrent sur `status: "active"` : sans celle-ci, un
 * contrat archivé devient définitivement invisible et impossible à restaurer.
 */
export async function getAllContracts(): Promise<ManagedContract[]> {
  const session = await getSession();
  if (!session?.user?.id) return [];

  const contracts = await prisma.contract.findMany({
    where: { userId: session.user.id },
    orderBy: [{ status: "asc" }, { amount: "desc" }],
  });

  return contracts.map((c) => ({
    id: c.id,
    name: c.name,
    provider: c.provider,
    contractNumber: c.contractNumber,
    category: c.category,
    amount: c.amount,
    frequency: c.frequency,
    debitDay: c.debitDay,
    anchorMonth: c.anchorMonth,
    startDate: c.startDate?.toISOString() ?? null,
    renewalDate: c.renewalDate?.toISOString() ?? null,
    clientNumber: c.clientNumber,
    clientPhone: c.clientPhone,
    website: c.website,
    notes: c.notes,
    status: c.status,
    createdAt: c.createdAt.toISOString(),
  }));
}
