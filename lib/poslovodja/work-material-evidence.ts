import { normalizeTerm } from "./catalog";

export type WorkMaterialConfirmation = {
  confirmationId: string;
  siteId: number;
  roomId: number;
  workerId: string;
  workDescription: string;
  materialIds: Array<string | number>;
  explicitlyConfirmed: boolean;
};

export type WorkMaterialEvidence = {
  confirmation_id: string;
  baustelle_id: number;
  room_id: number;
  worker_id: string;
  work_description: string;
  work_key: string;
  material_id: number;
};

/** Pure preparation only. Does not write or authorize a database operation.
 * Server must verify the signed session, site/room scope and confirmation provenance.
 */
export function prepareWorkMaterialEvidence(input: WorkMaterialConfirmation): WorkMaterialEvidence[] {
  const workDescription = input.workDescription.trim();
  const workKey = normalizeTerm(workDescription);
  if (!input.explicitlyConfirmed || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.confirmationId))
    return [];
  if (!Number.isSafeInteger(input.siteId) || input.siteId <= 0 || !Number.isSafeInteger(input.roomId) || input.roomId <= 0) return [];
  if (!input.workerId.trim() || workDescription.length < 4 || workDescription.length > 1000 || workKey.length < 4) return [];
  const ids = [...new Set(input.materialIds.map(Number))].filter(id => Number.isSafeInteger(id) && id > 0);
  return ids.map(id => ({
    confirmation_id: input.confirmationId,
    baustelle_id: input.siteId,
    room_id: input.roomId,
    worker_id: input.workerId.trim(),
    work_description: workDescription,
    work_key: workKey,
    material_id: id,
  }));
}
