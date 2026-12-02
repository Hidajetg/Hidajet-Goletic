import { normalizeTerm, type CatalogItem } from "./catalog";

export type ConfirmedMaterialUse = {
  workDescription: string;
  materialId: string | number;
  quantity: number | null;
  confirmedByWorker: boolean;
  status: "confirmed" | "draft" | "rejected";
};
export type LearnedMaterialSuggestion = {
  material: CatalogItem;
  confirmedOccurrences: number;
  workKey: string;
  requiresWorkerConfirmation: true;
};

/** Read-only aggregation. Caller must supply only authorized, relevant records.
 * Drafts, rejected entries and unconfirmed guesses are never training evidence.
 * This intentionally learns associations, NOT consumption amounts.
 */
export function learnedMaterialsForWork(
  workDescription: string,
  catalog: CatalogItem[],
  history: ConfirmedMaterialUse[],
): LearnedMaterialSuggestion[] {
  const workKey = normalizeTerm(workDescription);
  if (!workKey || workKey.length < 4) return [];
  const counts = new Map<string, number>();
  for (const entry of history) {
    if (entry.status !== "confirmed" || !entry.confirmedByWorker) continue;
    if (normalizeTerm(entry.workDescription) !== workKey) continue;
    const id = String(entry.materialId);
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  return catalog
    .filter(material => (counts.get(String(material.id)) || 0) > 0)
    .map(material => ({
      material,
      confirmedOccurrences: counts.get(String(material.id))!,
      workKey,
      requiresWorkerConfirmation: true as const,
    }))
    .sort((a, b) => b.confirmedOccurrences - a.confirmedOccurrences || String(a.material.name).localeCompare(String(b.material.name)));
}
