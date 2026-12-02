import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Preview currently has a legacy service-role value that is not a valid API key.
// Supabase's new sb_secret_* keys are the server-side replacement.
// Prefer the provisioned preview secret; keep production's working key order.
const serviceRoleKey = process.env.VERCEL_ENV === "preview"
  ? (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
  : (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY);

if (!supabaseUrl) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL nedostaje.");
}

if (!serviceRoleKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY nedostaje.");
}

export const supabaseAdmin = createClient(
  supabaseUrl,
  serviceRoleKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  }
);
