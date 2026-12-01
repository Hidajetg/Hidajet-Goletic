import { normalizeTerm } from "./catalog";

export type MaterialVoiceAnswer =
  | { kind: "skip" }
  | { kind: "quantity"; quantity: number; spokenUnit: string | null }
  | { kind: "unclear" };

const negative = /^(ne|nisam|nije|nista|ništa|nein|no|none|nicht|kein|keine|yoq|yo'q|nepouzil|nepouzil jsem|nepoužil|nepoužil jsem)\b/i;
const positive = /^(da|jesam|ja|yes|ano|ha)\b/i;
const unitWords = /(kg|kilogram(?:a|e)?|g|gram(?:a)?|l|lit(?:ar|ra|ara|re)?|kom(?:ada)?|st(?:uck|ueck)?|m2|m²|m|met(?:ar|ra|ara|re)?|paket(?:a)?|vre[cć](?:a|e)?|karton(?:a)?)/i;

/** Conservative parsing of the answer to ONE named material question.
 * Never interprets a number without context as a confirmed consumption entry.
 */
export function parseMaterialVoiceAnswer(transcript: string): MaterialVoiceAnswer {
  const spoken = transcript.trim().toLowerCase().replace(/,/g, ".");
  if (!spoken) return { kind: "unclear" };
  const normalized = normalizeTerm(spoken);
  if (negative.test(normalized)) return { kind: "skip" };
  const match = normalized.match(/(?:^|\s)(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return { kind: "unclear" };
  const quantity = Number(match[1]);
  if (!Number.isFinite(quantity) || quantity <= 0) return { kind: "unclear" };
  const before = normalized.slice(0, match.index).trim();
  const after = match[2].trim();
  // Require an explicit affirmative or a unit, not an arbitrary number in a sentence.
  const unit = after.match(unitWords)?.[0] ?? null;
  if (!positive.test(before) && !unit) return { kind: "unclear" };
  return { kind: "quantity", quantity, spokenUnit: unit };
}
