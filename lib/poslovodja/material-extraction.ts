import { normalizeTerm, type CatalogItem } from "./catalog";

/** Conservative preview extraction, never a confirmed inventory movement. */
export type Mention = { item: CatalogItem; spokenName: string; quantity: number | null; spokenUnit: string | null };
export type Extraction = { mentions: Mention[]; ambiguous: CatalogItem[][]; unmatchedText: string };

const numberWords: Record<string, number> = {
  jedan: 1, jedna: 1, jedno: 1, jednu: 1, dvije: 2, dva: 2, dve: 2, tri: 3,
  cetiri: 4, pet: 5, sest: 6, sedam: 7, osam: 8, neun: 9,
  ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, funf: 5,
  one: 1, two: 2, three: 3, four: 4, five: 5,
};
const units = new Set(["vreca", "vrecu", "vrece", "sack", "sacke", "bag", "bags", "kom", "komada", "stuck", "pieces", "kg", "l", "m", "m2"]);

/** Finds catalog names as whole phrases within an utterance, longest first.
 * No fuzzy substitutions: unknown names must remain unconfirmed.
 */
export function extractCatalogMentions(utterance: string, catalog: CatalogItem[]): Extraction {
  const spoken = normalizeTerm(utterance);
  const hits: { item: CatalogItem; name: string; start: number; end: number }[] = [];
  for (const item of catalog) {
    for (const raw of [item.name, ...(item.aliases || [])]) {
      const name = normalizeTerm(raw);
      if (!name) continue;
      let at = spoken.indexOf(name);
      while (at !== -1) {
        const end = at + name.length;
        if ((at === 0 || spoken[at - 1] === " ") && (end === spoken.length || spoken[end] === " "))
          hits.push({ item, name, start: at, end });
        at = spoken.indexOf(name, at + 1);
      }
    }
  }
  hits.sort((a, b) => b.name.length - a.name.length || a.start - b.start);
  const occupied = new Set<number>();
  const chosen: typeof hits = [];
  const ambiguous: CatalogItem[][] = [];
  for (const hit of hits) {
    if (Array.from({ length: hit.end - hit.start }, (_, i) => hit.start + i).some(i => occupied.has(i))) continue;
    const same = hits.filter(x => x.start === hit.start && x.end === hit.end);
    const unique = [...new Map(same.map(x => [String(x.item.id), x.item])).values()];
    if (unique.length > 1) { ambiguous.push(unique); }
    else chosen.push(hit);
    for (let i = hit.start; i < hit.end; i++) occupied.add(i);
  }
  chosen.sort((a, b) => a.start - b.start);
  const mentions = chosen.map((hit, index) => {
    const prevEnd = index ? chosen[index - 1].end : 0;
    const prefix = spoken.slice(prevEnd, hit.start).trim().split(" ");
    const suffix = spoken.slice(hit.end, index + 1 < chosen.length ? chosen[index + 1].start : spoken.length).trim().split(" ");
    const near = [...prefix.slice(-3), ...suffix.slice(0, 3)].filter(Boolean);
    const word = near.find(x => /^\d+(?:[.,]\d+)?$/.test(x) || numberWords[x] !== undefined);
    const quantity = word ? (numberWords[word] ?? Number(word.replace(",", "."))) : null;
    const spokenUnit = near.find(x => units.has(x)) ?? null;
    return { item: hit.item, spokenName: hit.name, quantity, spokenUnit };
  });
  const leftovers = spoken.split(" ").filter(word => !chosen.some(hit => hit.name.split(" ").includes(word)));
  return { mentions, ambiguous, unmatchedText: leftovers.join(" ") };
}
