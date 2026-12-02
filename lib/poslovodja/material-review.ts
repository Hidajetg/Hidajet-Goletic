/** Material draft: voice corrections are staged locally, never written to the database.
 * Catalog IDs must be resolved from the real catalog before persistence.
 */
export type MaterialReviewLine = {
  catalogId: string;
  displayName: string;
  quantity: number;
  unit: string;
};
export type MaterialReview = {
  lines: MaterialReviewLine[];
  confirmed: boolean;
  revision: number;
};
export type MaterialCorrection =
  | { kind: "set"; catalogId: string; quantity: number }
  | { kind: "remove"; catalogId: string };

export function createMaterialReview(lines: MaterialReviewLine[]): MaterialReview {
  if (lines.some(x => !x.catalogId || !x.displayName.trim() || !x.unit.trim() || !Number.isFinite(x.quantity) || x.quantity < 0))
    throw new Error("Invalid material draft.");
  if (new Set(lines.map(x => x.catalogId)).size !== lines.length)
    throw new Error("Duplicate catalog item.");
  return { lines: lines.map(x => ({ ...x })), confirmed: false, revision: 0 };
}

/** Any spoken or typed correction revokes earlier confirmation. */
export function correctMaterial(review: MaterialReview, correction: MaterialCorrection): MaterialReview {
  const index = review.lines.findIndex(x => x.catalogId === correction.catalogId);
  if (index < 0) throw new Error("Unknown catalog item. Ask worker to choose a matching item.");
  if (correction.kind === "set" && (!Number.isFinite(correction.quantity) || correction.quantity < 0))
    throw new Error("Invalid quantity.");
  const lines = review.lines.map(x => ({ ...x }));
  if (correction.kind === "remove") lines.splice(index, 1);
  else lines[index].quantity = correction.quantity;
  return { lines, confirmed: false, revision: review.revision + 1 };
}

/** Call only after a deliberate confirmation action on the large review screen.
 * This flag is NOT permission to persist; server authorization remains mandatory.
 */
export function confirmMaterial(review: MaterialReview, explicitlyConfirmed: boolean): MaterialReview {
  if (!explicitlyConfirmed) return { ...review, confirmed: false };
  if (review.lines.some(x => !x.catalogId || !Number.isFinite(x.quantity) || x.quantity < 0))
    throw new Error("Invalid material review.");
  return { ...review, confirmed: true };
}

export function materialCanBeSubmitted(review: MaterialReview): boolean {
  return review.confirmed && review.lines.every(x => !!x.catalogId && Number.isFinite(x.quantity) && x.quantity >= 0);
}

/** Display-only example; never assume these are actual catalog IDs or inventory. */
export const EXAMPLE_MATERIALS = [
  { displayName: "AM50", quantity: 2, unit: "vreće" },
  { displayName: "Estrich", quantity: 1, unit: "vreća" },
  { displayName: "Edelstein šine", quantity: 3, unit: "kom." },
] as const;
