import { normalizeTerm } from "./catalog";

const equivalents: Record<string, string> = {
  kg: "kg", kilogram: "kg", kilograma: "kg", kilogramm: "kg",
  g: "g", gram: "g", grama: "g", gramm: "g",
  l: "l", liter: "l", litra: "l", litara: "l", litre: "l",
  kom: "kom", komad: "kom", komada: "kom", stk: "kom", st: "kom", stuck: "kom", stueck: "kom",
  m: "m", metar: "m", metra: "m", meter: "m", lfm: "m",
  "m2": "m²", "m²": "m²",
  paket: "paket", paketa: "paket", pack: "paket",
  karton: "karton", kartona: "karton",
  vreca: "vreća", sack: "vreća",
};
export type MaterialUnitCheck = "match" | "missing" | "mismatch" | "unknown_catalog_unit";

export function checkMaterialUnit(spokenUnit: string | null, catalogUnit: string | null): MaterialUnitCheck {
  if (!catalogUnit?.trim()) return "unknown_catalog_unit";
  if (!spokenUnit?.trim()) return "missing";
  const spoken = equivalents[normalizeTerm(spokenUnit)] ?? normalizeTerm(spokenUnit);
  const catalog = equivalents[normalizeTerm(catalogUnit)] ?? normalizeTerm(catalogUnit);
  return spoken === catalog ? "match" : "mismatch";
}
