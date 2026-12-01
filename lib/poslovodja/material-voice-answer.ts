export type MaterialVoiceAnswer =
  | { kind: "skip" }
  | { kind: "quantity"; quantity: number; spokenUnit: string | null }
  | { kind: "unclear" };

const negative = /^(nisam|nije kori[sš]teno|nein|no|none|nicht verwendet|nepouzil|nepouzil jsem|yoq)\b/i;
const positive = /^(da|jesam|ja|yes|ano|ha)\b/i;
const units: Array<[RegExp, string]> = [
  [/^(kg|kilogram(?:a|e)?)\b/, "kg"],
  [/^(g|gram(?:a)?)\b/, "g"],
  [/^(l|lit(?:ar|ra|ara|re)?)\b/, "l"],
  [/^(kom(?:ada)?|stuck|stueck)\b/, "kom"],
  [/^(m2|m²)(?=\s|$)/, "m²"],
  [/^(m|met(?:ar|ra|ara|re)?)\b/, "m"],
  [/^(paket(?:a)?)\b/, "paket"],
  [/^(vrec(?:a|e)?)\b/, "vreća"],
  [/^(karton(?:a)?)\b/, "karton"],
];

/** Only handles one current material question. Unknowns require clarification. */
export function parseMaterialVoiceAnswer(transcript: string): MaterialVoiceAnswer {
  const spoken = transcript.trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ß/g, "ss").replace(/,/g, ".").replace(/\s+/g, " ");
  if (!spoken || /^(ne znam|ne znam koliko|i don't know|ich weiss nicht|ich weiß nicht|nev[ií]m)/.test(spoken)) return { kind: "unclear" };
  if (negative.test(spoken)) return { kind: "skip" };
  const match = spoken.match(/^(?:(da|jesam|ja|yes|ano|ha)\s+)?(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return { kind: "unclear" };
  const quantity = Number(match[2]);
  if (!Number.isFinite(quantity) || quantity <= 0) return { kind: "unclear" };
  const rest = match[3].trim();
  const unit = units.find(([pattern]) => pattern.test(rest))?.[1] ?? null;
  // Do not interpret an unrelated number as material consumption.
  if (!unit && !positive.test(spoken)) return { kind: "unclear" };
  // Unrecognized trailing text may refer to a different material.
  if (rest && !unit) return { kind: "unclear" };
  if (unit && !units.some(([pattern]) => pattern.test(rest) && rest.replace(pattern, "").trim() === "")) return { kind: "unclear" };
  return { kind: "quantity", quantity, spokenUnit: unit };
}
