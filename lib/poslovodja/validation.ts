/**
 * Poslovođa: deterministic validation before worker confirmation.
 * AI suggestions must never be treated as approved records.
 */
export type WorkEntry = {
  labelDe: string;
  durationMinutes: number;
  quantity?: number;
  unit?: "m2" | "lfm" | "Stk" | "Std" | "Pauschal";
  offerPositionId?: string;
};
export type TimeInterval = { start: string; end: string };
export type DayDraft = {
  entries: WorkEntry[];
  shifts: TimeInterval[];
  breaks: TimeInterval[];
};
export type DraftIssue = {
  code: "INVALID_TIME" | "OVERLAPPING_SHIFTS" | "OVERLAPPING_BREAKS" | "BREAK_OUTSIDE_SHIFT" | "INVALID_DURATION" | "MISSING_BREAK" | "PRODUCTIVITY_MISMATCH";
  message: string;
};

function minutes(value: string): number | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}
function interval(value: TimeInterval): [number, number] | null {
  const start = minutes(value.start);
  const end = minutes(value.end);
  return start === null || end === null || end <= start ? null : [start, end];
}
function overlap(a: [number, number], b: [number, number]): number {
  return Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]));
}
export function validateDayDraft(draft: DayDraft): {
  netWorkMinutes: number;
  productivityMinutes: number;
  issues: DraftIssue[];
} {
  const issues: DraftIssue[] = [];
  const shifts = draft.shifts.map(interval);
  const breaks = draft.breaks.map(interval);
  if (shifts.some(x => !x) || breaks.some(x => !x)) {
    issues.push({ code: "INVALID_TIME", message: "Invalid start or end time." });
  }
  const validShifts = shifts.filter((x): x is [number, number] => x !== null);
  const validBreaks = breaks.filter((x): x is [number, number] => x !== null);
  for (let i = 0; i < validShifts.length; i++) {
    for (let j = i + 1; j < validShifts.length; j++) {
      if (overlap(validShifts[i], validShifts[j]) > 0) {
        issues.push({ code: "OVERLAPPING_SHIFTS", message: "Shifts overlap." });
      }
    }
  }
  for (let i = 0; i < validBreaks.length; i++) {
    for (let j = i + 1; j < validBreaks.length; j++) {
      if (overlap(validBreaks[i], validBreaks[j]) > 0) {
        issues.push({ code: "OVERLAPPING_BREAKS", message: "Breaks overlap and must be corrected." });
      }
    }
    const covered = validShifts.reduce((sum, sh) => sum + overlap(validBreaks[i], sh), 0);
    if (covered !== validBreaks[i][1] - validBreaks[i][0]) {
      issues.push({ code: "BREAK_OUTSIDE_SHIFT", message: "Break is not entirely within a work shift." });
    }
  }
  // Calculate the union of shift minutes. Overlapping shifts remain an error,\n  // but must not inflate the reported daily hours.\n  const shiftMinutes = new Set<number>();\n  for (const [start, end] of validShifts) {\n    for (let minute = start; minute < end; minute++) shiftMinutes.add(minute);\n  }\n  const gross = shiftMinutes.size;
  // Count each break minute at most once, even if duplicate break intervals were entered.
  const breakMinutes = new Set<number>();
  for (const br of validBreaks) {
    for (const sh of validShifts) {
      const from = Math.max(br[0], sh[0]);
      const to = Math.min(br[1], sh[1]);
      for (let minute = from; minute < to; minute++) breakMinutes.add(minute);
    }
  }
  const netWorkMinutes = Math.max(0, gross - breakMinutes.size);
  const productivityMinutes = draft.entries.reduce((sum, entry) => sum + entry.durationMinutes, 0);
  if (draft.entries.some(entry => !Number.isFinite(entry.durationMinutes) || entry.durationMinutes < 0)) {
    issues.push({ code: "INVALID_DURATION", message: "Invalid activity duration." });
  }
  // Internal Solstone rule: if gross daily span exceeds four hours, require >=30 min break.
  if (gross > 240 && breakMinutes.size < 30) {
    issues.push({ code: "MISSING_BREAK", message: "Internal rule requires a 30-minute break for work over four hours." });
  }
  if (Number.isFinite(productivityMinutes) && netWorkMinutes !== productivityMinutes) {
    issues.push({ code: "PRODUCTIVITY_MISMATCH", message: `Productivity differs from net work by ${productivityMinutes - netWorkMinutes} minutes.` });
  }
  return { netWorkMinutes, productivityMinutes, issues };
}
