/** Poslovođa matches only existing catalog items and existing offer positions.
 * Unmatched input stays a proposal for human review, never a new catalog row.
 */
export type CatalogItem = { id: string | number; name: string; unit?: string | null; aliases?: string[] };
export type OfferItem = { id: string | number; titleDe: string; unit?: string | null; aliases?: string[] };
export type Match<T> = { status: "matched"; item: T; score: number } | { status: "ambiguous"; candidates: T[] } | { status: "unmatched"; query: string };

export function normalizeTerm(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase().replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function score(query: string, names: string[]): number {
  const q = normalizeTerm(query);
  if (!q) return 0;
  let best = 0;
  for (const raw of names) {
    const n = normalizeTerm(raw);
    if (!n) continue;
    if (q === n) return 100;
    if (q.length >= 4 && n.startsWith(q + " ")) best = Math.max(best, 75);
    if (n.length >= 4 && q.startsWith(n + " ")) best = Math.max(best, 65);
  }
  return best;
}
function match<T>(query: string, items: T[], names: (item: T) => string[]): Match<T> {
  const ranked = items.map(item => ({ item, score: score(query, names(item)) }))
    .filter(x => x.score >= 65).sort((a, b) => b.score - a.score);
  if (!ranked.length) return { status: "unmatched", query };
  if (ranked.length > 1 && ranked[0].score - ranked[1].score < 25)
    return { status: "ambiguous", candidates: ranked.filter(x => ranked[0].score - x.score < 25).map(x => x.item) };
  return { status: "matched", item: ranked[0].item, score: ranked[0].score };
}
export function matchMaterial(query: string, catalog: CatalogItem[]): Match<CatalogItem> {
  return match(query, catalog, item => [item.name, ...(item.aliases || [])]);
}
export function matchOfferPosition(query: string, offer: OfferItem[]): Match<OfferItem> {
  return match(query, offer, item => [item.titleDe, ...(item.aliases || [])]);
}
export type UnmatchedWorkProposal = { kind: "free_text_work"; originalText: string; translatedTitleDe?: string; requiresWorkerConfirmation: true };
export function proposeFreeTextWork(originalText: string): UnmatchedWorkProposal {
  return { kind: "free_text_work", originalText: originalText.trim(), requiresWorkerConfirmation: true };
}
export type UnmatchedMaterialProposal = { kind: "material_admin_review"; originalText: string; requiresAdminReview: true };
export function proposeUnknownMaterial(originalText: string): UnmatchedMaterialProposal {
  return { kind: "material_admin_review", originalText: originalText.trim(), requiresAdminReview: true };
}
