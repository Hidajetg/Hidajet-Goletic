/** Guided Poslovođa conversation. Drafts are never persisted by this module. */
export const STEPS = ["productivity", "material", "photos", "hours", "review"] as const;
export type Step = typeof STEPS[number];
export type Unit = "m2" | "lfm" | "Stk" | "Std" | "Pauschal";
export type Position = { id?: string; titleDe: string; unit: Unit; freeText?: boolean };
export type ActivityDraft = { position: Position; minutes?: number; quantity?: number };
export type MaterialDraft = { catalogId: string; name: string; unit: string; taken?: number; used?: number };
export type PhotoDraft = { storagePath: string; activityIndex?: number; captionDe?: string };
export type SupervisorDraft = {
  siteId: string;
  roomId: string;
  workerId: string;
  date: string;
  language: string;
  activities: ActivityDraft[];
  materials: MaterialDraft[];
  photos: PhotoDraft[];
  shifts: { start: string; end: string }[];
  breaks: { start: string; end: string }[];
  workerText: string;
  germanText: string;
  step: Step;
  confirmed: false;
};
export function nextStep(step: Step): Step {
  const index = STEPS.indexOf(step);
  return STEPS[Math.min(index + 1, STEPS.length - 1)];
}
export function questionForPosition(position: Position): "quantity" | "duration" {
  return position.unit === "m2" || position.unit === "lfm" || position.unit === "Stk"
    ? "quantity"
    : "duration";
}
export function missingActivityFields(activity: ActivityDraft): string[] {
  const missing: string[] = [];
  if (questionForPosition(activity.position) === "quantity" && (activity.quantity === undefined || activity.quantity < 0)) missing.push("quantity");
  if (activity.minutes === undefined || activity.minutes < 0) missing.push("duration");
  return missing;
}
export function readyForReview(draft: SupervisorDraft): boolean {
  return draft.step === "review" &&
    !!draft.siteId && !!draft.roomId && !!draft.workerId &&
    !!draft.workerText.trim() && !!draft.germanText.trim() &&
    draft.activities.every(a => missingActivityFields(a).length === 0) &&
    draft.materials.every(m => !!m.catalogId && !!m.name.trim() && !!m.unit.trim() &&
      (m.taken !== undefined || m.used !== undefined) &&
      (m.taken === undefined || (Number.isFinite(m.taken) && m.taken >= 0)) &&
      (m.used === undefined || (Number.isFinite(m.used) && m.used >= 0))) &&
    draft.photos.every(p => !!p.storagePath);
}
/** Only the server may accept a confirmed draft, after auth, access and validation. */
export type ConfirmedSupervisorDraft = Omit<SupervisorDraft, "confirmed"> & { confirmed: true; confirmedAt: string };
