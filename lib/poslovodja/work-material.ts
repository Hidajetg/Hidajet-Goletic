import { normalizeTerm, type CatalogItem } from "./catalog";
import { learnedMaterialsForWork, type ConfirmedMaterialUse } from "./work-material-learning";

export type WorkMaterialHint = {
  reason: "tile_adhesive" | "ytong" | "chases" | "waterproofing";
  promptBa: string;
  promptDe: string;
  catalogSuggestions: CatalogItem[];
  optional: true;
};

/** Suggestions are questions, never recorded consumption or automatic catalog matches.
 * Prefer an actual offer description / confirmed productivity text over a guessed material.
 */
export function suggestMaterialsForWork(workDescription: string, catalog: CatalogItem[], history: ConfirmedMaterialUse[] = []): WorkMaterialHint | null {
  const work = normalizeTerm(workDescription);
  if (!work) return null;
  let reason: WorkMaterialHint["reason"] | null = null;
  let promptBa = "";
  let promptDe = "";
  let materialTerms: string[] = [];
  if (/(hidroizolacij|hydroizolacij|abdichtung|dichtschlamm|verbundabdichtung|waterproofing)/.test(work)) {
    reason = "waterproofing";
    promptBa = "Jesi li za hidroizolaciju koristio uobičajene materijale ili nešto drugo? Koje proizvode i koliko si potrošio?";
    promptDe = "Hast du für die Abdichtung die üblichen Materialien oder andere verwendet? Welche Produkte und wie viel?";
    materialTerms = ["abdichtung", "dicht", "hidroizol", "grundierung", "primer", "dichtband", "brtven", "manschette", "manzeta", "pd 1k", "ae 100", "flussigfolie"];
  } else if (/\b(ytong|porenbeton|gasbeton)\b/.test(work) && /\b(zid\w*|mauer\w*|kleb\w*|blok\w*|block\w*)\b/.test(work)) {
    reason = "ytong";
    promptBa = "Jesi li danas trošio Ytong blokove ili ljepilo za Ytong? Ako jesi, koliko i u kojoj jedinici?";
    promptDe = "Hast du heute Ytong-Steine oder Ytong-Kleber verbraucht? Wenn ja, wie viel und in welcher Einheit?";
    materialTerms = ["ytong", "porenbeton", "gasbeton"];
  } else if (/\b(slic\w*|schlitz\w*|stemm\w*)\b/.test(work)) {
    reason = "chases";
    promptBa = "Jesi li za šliceve potrošio Röfix 620, PU pjenu ili drugi materijal? Koliko? Ako nisi, reci 'nisam'.";
    promptDe = "Hast du für die Schlitze Röfix 620, PU-Schaum oder anderes Material verbraucht? Wie viel? Falls nichts, sag 'nichts'.";
    materialTerms = ["rofix 620", "schlitzmortel", "pu schaum", "pu pjena"];
  } else if (/\b(keramik\w*|plocic\w*|fliesen\w*|fliese\w*|platten\w*)\b/.test(work) && /\b(lijep\w*|ljep\w*|kleb\w*|verleg\w*|postavlj\w*)\b/.test(work)) {
    reason = "tile_adhesive";
    promptBa = "Koje si ljepilo koristio za keramiku i koliko si potrošio? Ako nisi trošio novo ljepilo, reci 'nisam'.";
    promptDe = "Welchen Fliesenkleber hast du verwendet und wie viel verbraucht? Falls keinen, sag 'keinen'.";
    materialTerms = ["kleber", "ljepilo", "fliesenkleber", "mureflex", "profilflex", "schnellflex", "mfk 45", "mfk 51", "kpf 35", "kpf 31", "sfk 85"];
  }
  if (!reason) return null;
  const learned = learnedMaterialsForWork(workDescription, catalog, history);
  const learnedIds = new Set(learned.map(item => String(item.material.id)));
  const fallback = catalog.filter(item => {
    const names = [item.name, ...(item.aliases || [])].map(normalizeTerm);
    return names.some(name => materialTerms.some(term => name.includes(term)));
  });
  // Confirmed use ranks first. Unseen catalog products follow without invented usage counts.
  const catalogSuggestions = [...learned.map(item => item.material), ...fallback.filter(item => !learnedIds.has(String(item.id)))].slice(0, 8);
  return { reason, promptBa, promptDe, catalogSuggestions, optional: true };
}
