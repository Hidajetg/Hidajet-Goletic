import { matchMaterial, normalizeTerm, type CatalogItem } from "./catalog";

/** Pure state machine: nothing here writes to the database. */
export type MaterialResolution =
  | { status: "recognized"; item: CatalogItem; confirmed: false }
  | { status: "clarify"; spoken: string; suggestions: CatalogItem[] }
  | { status: "offer_free_entry"; spoken: string }
  | { status: "free_entry"; name: string; workerApproved: true; catalogStatus: "pending" }
  | { status: "rejected"; spoken: string };

export function resolveSpokenMaterial(spoken: string, catalog: CatalogItem[]): MaterialResolution {
  const cleaned = spoken.trim();
  if (!cleaned) return { status: "clarify", spoken: cleaned, suggestions: [] };
  const result = matchMaterial(cleaned, catalog);
  if (result.status === "matched") return { status: "recognized", item: result.item, confirmed: false };
  if (result.status === "ambiguous") return { status: "clarify", spoken: cleaned, suggestions: result.candidates };
  return { status: "offer_free_entry", spoken: cleaned };
}

/** A worker can confirm a suggested existing item, but never silently accept it. */
export function confirmSuggestedMaterial(item: CatalogItem): MaterialResolution {
  return { status: "recognized", item, confirmed: false };
}

/** Only an explicit yes creates a staged free-text entry. */
export function answerFreeEntry(
  proposed: Extract<MaterialResolution, { status: "offer_free_entry" }>,
  approved: boolean,
  catalog: CatalogItem[],
): MaterialResolution {
  if (!approved) return { status: "rejected", spoken: proposed.spoken };
  const name = proposed.spoken.trim();
  if (!name) return { status: "rejected", spoken: proposed.spoken };
  const existing = catalog.filter(item =>
    [item.name, ...(item.aliases || [])].some(alias => normalizeTerm(alias) === normalizeTerm(name)),
  );
  if (existing.length) return { status: "clarify", spoken: name, suggestions: existing };
  return { status: "free_entry", name, workerApproved: true, catalogStatus: "pending" };
}

/** Catalog promotion is a separate authorized operation after duplicate checks.
 * Staging a free entry never inserts a global catalog row.
 */
