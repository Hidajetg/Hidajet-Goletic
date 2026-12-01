import type { CatalogItem, OfferItem } from "./catalog";

/** Pure adapters for the EXISTING Solstone tables. No database writes. */
export type ExistingMaterial = {
  id: number;
  group_id?: number | null;
  naziv: string;
  jedinica: string | null;
  naziv_de?: string | null;
  naziv_ba?: string | null;
  naziv_en?: string | null;
  naziv_uz?: string | null;
  active?: boolean | null;
};
export function mapExistingMaterials(rows: ExistingMaterial[]): CatalogItem[] {
  return rows.filter(x => x.active !== false).map(x => ({
    id: String(x.id),
    name: x.naziv,
    unit: x.jedinica,
    aliases: [x.naziv_de, x.naziv_ba, x.naziv_en, x.naziv_uz]
      .filter((name): name is string => !!name && !!name.trim()),
  }));
}
export type ExistingOfferWork = {
  id: number;
  [column: string]: unknown;
};
/** Verified against public.ai_offer_work_plans schema (2026-12-01). */
export type ExistingOfferWorkPlan = {
  id: number;
  baustelle_id: number;
  room_id: number | null;
  description_de: string | null;
  translated_names: Record<string, unknown> | null;
  unit: string | null;
  is_pauschal: boolean | null;
};
export function mapExistingOfferWorkPlans(rows: ExistingOfferWorkPlan[]): OfferItem[] {
  return rows.flatMap(row => {
    const titleDe = row.description_de?.trim();
    if (!titleDe) return [];
    const aliases = Object.values(row.translated_names || {}).filter((x): x is string => typeof x === "string" && !!x.trim());
    return [{ id: String(row.id), titleDe, unit: row.unit, aliases }];
  });
}
/** Compatibility mapper for other offer sources. */
export function mapOfferPositions(
  rows: ExistingOfferWork[],
  getTitleDe: (row: ExistingOfferWork) => string | null,
  getUnit: (row: ExistingOfferWork) => string | null = () => null,
): OfferItem[] {
  return rows.flatMap(row => {
    const titleDe = getTitleDe(row)?.trim();
    if (!titleDe) return [];
    return [{ id: String(row.id), titleDe, unit: getUnit(row) }];
  });
}

/** Keep real material group IDs for work-specific questions. */
export function mapGroupedMaterials(rows: ExistingMaterial[]): import("./material-groups").GroupedMaterial[] {
  return mapExistingMaterials(rows).map(item => ({
    ...item,
    groupId: rows.find(row => String(row.id) === String(item.id))?.group_id ?? null,
  }));
}
