import type { CalendarContract } from "./calendar";

const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * Un contrat correspond-il à la recherche ? Nom, fournisseur, référence ou
 * numéro client, sans tenir compte de la casse ni des accents : « edf
 * electricite » doit trouver « EDF Électricité ».
 */
export function matchesSearch(contract: CalendarContract, query: string): boolean {
  const needle = normalize(query.trim());
  if (!needle) return true;
  return [contract.name, contract.provider, contract.contractNumber, contract.clientNumber].some(
    (field) => field && normalize(field).includes(needle),
  );
}
