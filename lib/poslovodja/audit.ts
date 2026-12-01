import { type SupervisorDraft, missingActivityFields } from "./flow";
import { validateDayDraft } from "./validation";

/** Five checks before an AI draft may be offered for final confirmation.
 * This is a conservative preflight check, NOT server authorization.
 */
export type AuditFinding = { pass: 1 | 2 | 3 | 4 | 5; code: string; details: string };
export function auditSupervisorDraft(draft: SupervisorDraft): AuditFinding[] {
  const findings: AuditFinding[] = [];
  const add = (pass: AuditFinding["pass"], code: string, details: string) => findings.push({ pass, code, details });

  // 1. Identity, language, conversation and site context.
  if (!draft.siteId || !draft.roomId || !draft.workerId || !/^\d{4}-\d{2}-\d{2}$/.test(draft.date))
    add(1, "MISSING_CONTEXT", "Site, room, worker and valid date are required.");
  if (!["ba", "de", "uz", "cz", "en"].includes(draft.language))
    add(1, "INVALID_LANGUAGE", "Unsupported worker language.");
  if (!draft.workerText.trim()) add(1, "MISSING_WORKER_TEXT", "Worker must see their original-language text.");

  // 2. Productivity and German official description.
  if (!draft.activities.length) add(2, "NO_ACTIVITIES", "Worker must explicitly confirm no productivity, or enter activities.");
  draft.activities.forEach((activity, index) => {
    if (!activity.position.titleDe.trim()) add(2, "MISSING_GERMAN_POSITION", `Activity ${index + 1} has no German description.`);
    const missing = missingActivityFields(activity);
    if (missing.length) add(2, "INCOMPLETE_ACTIVITY", `Activity ${index + 1}: ${missing.join(", ")}.`);
    if (activity.quantity !== undefined && !Number.isFinite(activity.quantity)) add(2, "INVALID_QUANTITY", `Activity ${index + 1} quantity is invalid.`);
    if (activity.minutes !== undefined && !Number.isFinite(activity.minutes)) add(2, "INVALID_DURATION", `Activity ${index + 1} duration is invalid.`);
  });

  // 3. Material catalog, photos and association.
  draft.materials.forEach((material, index) => {
    if (!material.catalogId || !material.name || !material.unit) add(3, "UNKNOWN_MATERIAL", `Material ${index + 1} must be matched to the catalog.`);
    if (material.taken === undefined && material.used === undefined)
      add(3, "MISSING_MATERIAL_QUANTITY", `Material ${index + 1} needs a taken or used amount.`);
    for (const n of [material.taken, material.used]) if (n !== undefined && (!Number.isFinite(n) || n < 0))
      add(3, "INVALID_MATERIAL_QUANTITY", `Material ${index + 1} has an invalid quantity.`);
  });
  draft.photos.forEach((photo, index) => {
    if (!photo.storagePath) add(3, "MISSING_PHOTO_PATH", `Photo ${index + 1} has not been uploaded.`);
    if (photo.activityIndex !== undefined && (!Number.isInteger(photo.activityIndex) || photo.activityIndex < 0 || photo.activityIndex >= draft.activities.length))
      add(3, "INVALID_PHOTO_LINK", `Photo ${index + 1} refers to an unknown activity.`);
    if (photo.activityIndex !== undefined && !photo.captionDe?.trim())
      add(3, "MISSING_GERMAN_CAPTION", `Productivity photo ${index + 1} needs a German caption.`);
  });

  // 4. Shifts, breaks, overlap and reconciliation.
  if (!draft.shifts.length) add(4, "MISSING_SHIFTS", "At least one work interval is required.");
  const check = validateDayDraft({
    entries: draft.activities.map(a => ({ labelDe: a.position.titleDe, durationMinutes: a.minutes ?? Number.NaN })),
    shifts: draft.shifts,
    breaks: draft.breaks,
  });
  check.issues.forEach(issue => add(4, issue.code, issue.message));

  // 5. Final review in both languages, explicit worker confirmation only.
  if (draft.step !== "review") add(5, "NOT_AT_REVIEW", "Draft has not reached final review.");
  if (!draft.germanText.trim()) add(5, "MISSING_GERMAN_RECORD", "German official record must be visible.");
  if (draft.confirmed !== false) add(5, "UNEXPECTED_CONFIRMATION", "Unconfirmed draft must remain unconfirmed.");
  return findings;
}
