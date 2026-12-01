/** Question planner for Solstone's existing productivity positions.
 * Never infer missing measurements, formats, or material movements.
 */
export type ProductivityKind = "floor" | "wall" | "linear" | "free";
export type ProductivityMeasurements = {
  lengthM?: number | null;
  widthM?: number | null;
  heightM?: number | null;
  areaM2?: number | null;
  linearM?: number | null;
  durationMinutes?: number | null;
  ceramicFormat?: string | null;
  ceramicName?: string | null;
  workName?: string | null;
  wallOrientation?: "left" | "right" | "front" | "entrance" | null;
  unit?: string | null;
};
export type QuestionKey =
  | "work_name" | "unit" | "floor_length" | "floor_width" | "wall_length"
  | "wall_height" | "area" | "linear_metres" | "duration"
  | "ceramic_name" | "ceramic_format" | "wall_orientation";

export function productivityQuestions(
  kind: ProductivityKind,
  value: ProductivityMeasurements,
  isCeramicWork: boolean,
  projectMeasuredInM2 = false,
): QuestionKey[] {
  const questions: QuestionKey[] = [];
  if (kind === "free") {
    if (!value.workName?.trim()) questions.push("work_name");
    if (!value.unit?.trim()) questions.push("unit");
  } else if (kind === "linear" && !projectMeasuredInM2) {
    if (!(value.linearM != null && value.linearM > 0)) questions.push("linear_metres");
  } else if (kind === "floor" || (kind === "linear" && projectMeasuredInM2)) {
    if (!(value.areaM2 != null && value.areaM2 > 0)) {
      if (!(value.lengthM != null && value.lengthM > 0)) questions.push("floor_length");
      if (!(value.widthM != null && value.widthM > 0)) questions.push("floor_width");
      // When both dimensions exist, the UI proposes their product for explicit confirmation.
    }
  } else if (kind === "wall") {
    if (!value.wallOrientation) questions.push("wall_orientation");
    if (!(value.areaM2 != null && value.areaM2 > 0)) {
      if (!(value.lengthM != null && value.lengthM > 0)) questions.push("wall_length");
      if (!(value.heightM != null && value.heightM > 0)) questions.push("wall_height");
      if (questions.length) questions.push("area");
    }
  }
  if (isCeramicWork) {
    if (!value.ceramicFormat?.trim()) questions.push("ceramic_format");
    if (!value.ceramicName?.trim()) questions.push("ceramic_name");
  }
  if (!(value.durationMinutes != null && value.durationMinutes > 0)) questions.push("duration");
  return questions;
}

export type CeramicMovement = {
  takenCartons?: number | null;
  consumedCartons?: number | null;
  reservedOnSiteCartons?: number | null;
  returnedToCompanyCartons?: number | null;
};
export type MovementKey = keyof CeramicMovement;
export function ceramicMovementQuestions(m: CeramicMovement): MovementKey[] {
  return (["takenCartons", "consumedCartons", "reservedOnSiteCartons", "returnedToCompanyCartons"] as const)
    .filter(key => m[key] == null);
}
export function checkCeramicMovement(m: CeramicMovement): string[] {
  const issues: string[] = [];
  const values = [m.takenCartons, m.consumedCartons, m.reservedOnSiteCartons, m.returnedToCompanyCartons];
  if (values.some(v => v == null)) issues.push("MISSING_MOVEMENT");
  if (values.some(v => v != null && (!Number.isFinite(v) || v < 0))) issues.push("INVALID_QUANTITY");
  if (values.every(v => v != null && Number.isFinite(v) && v >= 0)) {
    const [taken, used, reserved, returned] = values as number[];
    // Without an opening balance, this is a warning, not a stock ledger reconciliation.
    if (taken !== used + reserved + returned) issues.push("MOVEMENT_DIFFERENCE");
  }
  return issues;
}

/** Inventory reconciliation needs an independently verified opening balance.
 * ReservedOnSiteCartons is the CLOSING stock, not an additional consumption.
 * Never invent opening stock from the current spoken entry.
 */
export function reconcileCeramicStock(
  movement: CeramicMovement,
  openingStockCartons: number | null,
): { status: "incomplete" | "opening_unknown" | "balanced" | "difference"; expectedClosing: number | null; difference: number | null } {
  const values = [movement.takenCartons, movement.consumedCartons, movement.reservedOnSiteCartons, movement.returnedToCompanyCartons];
  if (values.some(x => x == null || !Number.isFinite(x) || x < 0))
    return { status: "incomplete", expectedClosing: null, difference: null };
  if (openingStockCartons == null || !Number.isFinite(openingStockCartons) || openingStockCartons < 0)
    return { status: "opening_unknown", expectedClosing: null, difference: null };
  const expectedClosing = openingStockCartons + movement.takenCartons! - movement.consumedCartons! - movement.returnedToCompanyCartons!;
  const difference = expectedClosing - movement.reservedOnSiteCartons!;
  return { status: Math.abs(difference) < 0.000001 ? "balanced" : "difference", expectedClosing, difference };
}

/** Calculated area is a suggestion, not a saved quantity; worker must confirm it. */
export function proposedAreaM2(kind: "floor" | "wall", m: ProductivityMeasurements): number | null {
  const widthOrHeight = kind === "floor" ? m.widthM : m.heightM;
  if (m.lengthM == null || widthOrHeight == null || !Number.isFinite(m.lengthM) || !Number.isFinite(widthOrHeight) || m.lengthM <= 0 || widthOrHeight <= 0) return null;
  return Math.round(m.lengthM * widthOrHeight * 10000) / 10000;
}
