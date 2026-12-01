import type { CatalogItem, OfferItem } from "./catalog";

/** Pure adapters for the EXISTING Solstone tables. No database writes. */
export type ExistingMaterial = {
  id: number;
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
/** Offer mapping requires verification of actual column names; never guess titles. */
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
