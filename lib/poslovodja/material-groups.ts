import { normalizeTerm, type CatalogItem } from "./catalog";
import { learnedMaterialsForWork, type ConfirmedMaterialUse } from "./work-material-learning";

export type GroupedMaterial = CatalogItem & { groupId: number | null };
export type WorkGroup = { groupId: number; label: string };
export const WORK_MATERIAL_GROUPS: readonly WorkGroup[] = [
  { groupId: 13, label: "Priprema podloge" },
  { groupId: 22, label: "Estrich" },
  { groupId: 15, label: "Hidroizolacija" },
  { groupId: 16, label: "Ljepilo" },
  { groupId: 17, label: "Schienen" },
  { groupId: 18, label: "Fuge" },
  { groupId: 19, label: "Silikoni" },
  { groupId: 20, label: "Terase" },
  { groupId: 21, label: "Dodaci" },
];

export function workMaterialGroupIds(description: string): number[] {
  const work = normalizeTerm(description);
  if (!work) return [];
  const groups: number[] = [];
  if (/(hidroizol|hydroizol|abdicht|dichtfolie|dichtband)/.test(work)) groups.push(15);
  if (/(estrich|estrih|glazur|ausgleichsmasse)/.test(work)) groups.push(22);
  if (/(priprem|grundier|grundputz|untergrund|slic|schlitz|ytong|porenbeton|mauer)/.test(work)) groups.push(13);
  if (/(lijep|ljep|kleber|kleben|verleg|keramik|fliesen)/.test(work)) groups.push(16);
  if (/(schiene|sina|sine|profil)/.test(work)) groups.push(17);
  if (/(fugir|verfug|fugen|fuge)/.test(work) && !/(silikon|silicon|acryl|akril)/.test(work)) groups.push(18);
  if (/(silikon|silicon|acryl|akril)/.test(work)) groups.push(19);
  if (/(teras|terrass|stelzlager)/.test(work)) groups.push(20);
  return [...new Set(groups)];
}

/** Confirmed material links come first, then matching catalog groups.
 * No assumed quantities or automatic catalog insertions.
 */
export function suggestGroupedMaterials(
  description: string,
  catalog: GroupedMaterial[],
  history: ConfirmedMaterialUse[] = [],
): GroupedMaterial[] {
  const groups = new Set(workMaterialGroupIds(description));
  const learned = learnedMaterialsForWork(description, catalog, history);
  const knownIds = new Set(learned.map(item => String(item.material.id)));
  return [
    ...learned.map(item => item.material as GroupedMaterial),
    ...catalog.filter(item => item.groupId !== null && groups.has(item.groupId) && !knownIds.has(String(item.id))),
  ];
}

/** One question at a time; a worker may skip a suggestion without recording use. */
export type MaterialQuestion = {
  materialId: string | number;
  materialName: string;
  unit: string | null;
  promptBa: string;
  promptDe: string;
  requiresQuantityConfirmation: true;
};
export function materialQuestionsForWork(
  description: string,
  catalog: GroupedMaterial[],
  history: ConfirmedMaterialUse[] = [],
  answeredMaterialIds: Array<string | number> = [],
): MaterialQuestion[] {
  const answered = new Set(answeredMaterialIds.map(String));
  return suggestGroupedMaterials(description, catalog, history)
    .filter(material => !answered.has(String(material.id)))
    .map(material => ({
      materialId: material.id,
      materialName: material.name,
      unit: material.unit ?? null,
      promptBa: `Jesi li za ovaj posao koristio ${material.name}? Ako jesi, koliko (${material.unit || "navedi jedinicu"})? Ako nisi, reci 'nisam'.`,
      promptDe: `Hast du für diese Arbeit ${material.name} verwendet? Wenn ja, wie viel (${material.unit || "Einheit angeben"})? Falls nicht, sag 'nein'.`,
      requiresQuantityConfirmation: true as const,
    }));
}
