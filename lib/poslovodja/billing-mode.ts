/** Site-level billing mode is an administrator-owned setting.
 * Do not infer it from room area or from a worker's choice.
 * Database migration and authorization are required before persistence.
 */
export type BillingMode = "m2" | "position" | "unknown";
export type SiteBillingConfig = {
  baustelleId: number;
  mode: BillingMode;
  configuredByAdmin: boolean;
};
export function resolveBillingMode(config: SiteBillingConfig | null): BillingMode {
  if (!config || !config.configuredByAdmin) return "unknown";
  return config.mode === "m2" || config.mode === "position" ? config.mode : "unknown";
}
export function canApplyProjectM2(config: SiteBillingConfig | null): boolean {
  return resolveBillingMode(config) === "m2";
}
