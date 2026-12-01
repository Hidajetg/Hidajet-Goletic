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
};
export type QuestionKey =
  | "work_name" | "unit" | "floor_length" | "floor_width" | "wall_length"
  | "wall_height" | "area" | "linear_metres" | "duration"
  | "ceramic_name" | "ceramic_format";

export function productivityQuestions(
  kind: ProductivityKind,
  value: ProductivityMeasurements,
  isCeramicWork: boolean,
): QuestionKey[] {
  const questions: QuestionKey[] = [];
  if (kind === "free") {
    questions.push("work_name", "unit");
  } else if (kind === "linear") {
    if (!(value.linearM != null && value.linearM > 0)) questions.push("linear_metres");
  } else if (kind === "floor") {
    if (!(value.areaM2 != null && value.areaM2 > 0)) {
      if (!(value.lengthM != null && value.lengthM > 0)) questions.push("floor_length");
      if (!(value.widthM != null && value.widthM > 0)) questions.push("floor_width");
      if (questions.length) questions.push("area");
    }
  } else if (kind === "wall") {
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
    if (taken !== used + reserved + returned) issues.push("MOVEMENT_DIFFERENCE");
  }
  return issues;
}
