import { supabaseAdmin } from "./supabase-admin";
import { getVerifiedAppUser } from "./verified-dashboard-admin";

export type VerifiedPoslovodjaUser = NonNullable<Awaited<ReturnType<typeof getVerifiedAppUser>>>;

function todayInVienna(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Vienna", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}

function normalizedName(name: unknown): string {
  return String(name ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("de-AT");
}

/** Worker access is limited to construction sites assigned to them TODAY.
 * Admins may inspect all sites. Fail closed if calendar lookup is incomplete.
 * Do not use any client-supplied worker identity for authorization.
 */
export async function canAccessPoslovodjaSite(
  user: VerifiedPoslovodjaUser,
  siteId: number,
): Promise<boolean> {
  if (!Number.isSafeInteger(siteId) || siteId <= 0) return false;
  // Archived workers must never regain access through a still-valid cookie.
  const worker = await supabaseAdmin.from("workers")
    .select("id,active,archived_at").eq("id", Number(user.id)).maybeSingle();
  if (worker.error || !worker.data || worker.data.active === false || worker.data.archived_at) return false;
  if (user.isAdmin) return true;
  const { data, error } = await supabaseAdmin.from("work_calendar")
    .select("worker_name")
    .eq("baustelle_id", siteId)
    .eq("datum", todayInVienna())
    .limit(501);
  if (error || !data || data.length > 500) return false;
  const workerName = normalizedName(user.name);
  return data.some((row) => normalizedName(row.worker_name) === workerName);
}
