import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getVerifiedAppUser } from "../../../lib/verified-dashboard-admin";
import { canAccessPoslovodjaSite } from "../../../lib/poslovodja-site-access";
import { supabaseAdmin } from "../../../lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store" };
const languageNames: Record<string, string> = {
  de: "German (Deutsch, Austrian construction terminology)", ba: "Bosnian (bosanski, ijekavica)",
  uz: "Uzbek (o‘zbek tili)", cz: "Czech (čeština)", en: "English",
};
const languageCodes: Record<string, string> = {
  de: "de", ba: "bs", uz: "uz", cz: "cs", en: "en",
};
const stages: Record<string, string> = {
  productivity: "the work and completed quantities (Produktivität)",
  material: "materials taken and used (Material)",
  photos: "photos (Fotos)",
  hours: "working hours and breaks (Arbeitsstunden)",
  review: "reviewing the unsaved draft before confirmation (Bestätigung)",
};
function parseId(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const s = String(value);
  if (!/^[1-9]\d*$/.test(s)) return null;
  const number = Number(s);
  return Number.isSafeInteger(number) ? number : null;
}
function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: privateHeaders });
}

/** Preview-only: returns a short-lived Realtime client secret to an authorized
 * worker. The permanent OpenAI key never leaves the server. No database writes.
 * Audio will be sent to OpenAI only after the worker presses Start.
 */
export async function POST(request: Request) {
  if (process.env.VERCEL_ENV !== "preview" && process.env.NODE_ENV === "production")
    return jsonError("AI voice is enabled only in the test version.", 403);
  const key = process.env.OPENAI_API_KEY;
  if (!key) return jsonError("OpenAI API key is not configured for Preview. No voice session was started.", 503);

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin)
    return jsonError("Invalid request origin.", 403);

  try {
    const user = await getVerifiedAppUser();
    if (!user) return jsonError("Prijava je istekla / Bitte erneut anmelden.", 401);

    const body = await request.json().catch(() => null);
    const siteId = parseId(body?.siteId);
    const roomId = parseId(body?.roomId);
    if (!siteId || !roomId) return jsonError("Invalid room or site.", 400);
    const language = typeof body?.language === "string" && languageNames[body.language]
      ? body.language : "ba";
    const stage = typeof body?.stage === "string" && stages[body.stage]
      ? body.stage : "productivity";

    if (!await canAccessPoslovodjaSite(user, siteId))
      return jsonError("Radnik nije raspoređen na ovo gradilište danas.", 403);

    const [site, room, positions, materials] = await Promise.all([
      supabaseAdmin.from("baustellen").select("id,naziv").eq("id", siteId).maybeSingle(),
      supabaseAdmin.from("prostorije").select("id,naziv,baustelle_id")
        .eq("baustelle_id", siteId).eq("id", roomId).maybeSingle(),
      supabaseAdmin.from("ai_offer_work_plans").select("description_de,unit,room_id")
        .eq("baustelle_id", siteId).limit(251),
      supabaseAdmin.from("materials").select("naziv,jedinica,active")
        .eq("active", true).limit(201),
    ]);
    if (site.error || room.error || positions.error || materials.error ||
      !site.data || !room.data || !positions.data || !materials.data ||
      positions.data.length > 250 || materials.data.length > 200)
      return jsonError("Gradilište, soba ili katalog nisu dostupni.", 503);

    const offers = positions.data
      .filter(p => p.room_id === null || Number(p.room_id) === roomId)
      .map(p => [p.description_de, p.unit].filter(Boolean).join(" / "))
      .filter(Boolean).slice(0, 60);
    const catalog = materials.data
      .map(m => [m.naziv, m.jedinica].filter(Boolean).join(" / "))
      .filter(Boolean).slice(0, 120);
    const instructions = [
      "You are Poslovođa, Solstone's conversational construction-site foreman.",
      "Use a natural, calm, clear MALE voice, with a respectful and helpful tone. Keep responses short.",
      "The worker selected " + languageNames[language] + ". This is the ONLY language for ALL spoken replies and questions.",
      "Do not switch to English or German merely because the instructions, database, stage labels or offer descriptions contain these languages.",
      "Keep project names, proper nouns, brands and technical catalog names unchanged, but explain them in the chosen language.",
      "Use Bosnian ijekavian phrasing for BA/HR; do not interleave German or English sentences.",
      "If transcription is unclear, ask the worker to repeat in the selected language. Switch languages only on the worker's explicit request.",
      "The worker is in Baustelle: " + String(site.data.naziv).slice(0, 120) +
        ", room: " + String(room.data.naziv).slice(0, 120) + ".",
      "Current screen is " + stages[stage] + ".",
      "You can HELP PREPARE a draft; you CANNOT write, update, upload or confirm any records.",
      "Never claim any entry, picture, work hour or material was saved.",
      "Ask ONE specific follow-up question at a time. Never invent work quantities, dates, time, breaks, prices, stock or offer positions.",
      "For hours ask exact start/end and pause; apply internal Solstone rule: more than 4h requires at least 30min break.",
      "For materials ask what was actually used or taken, and ask for confirmation of quantities.",
      "Workers may say 'I don't know'; mark unknown instead of guessing.",
      "When the user says correct, repeat or next, respond conversationally, but do not change database state.",
      "Only these existing offer work items were found: " +
        (offers.length ? offers.join("; ") : "NONE. Do not invent an offer position; ask the administrator."),
      "Existing material catalog names (suggestions only; never infer consumption): " +
        (catalog.length ? catalog.join("; ") : "none available."),
      "Greet the worker with a short question about " + stages[stage] +
        " in " + languageNames[language] + ". Do not mention APIs or internal technical details.",
    ].join("\n");

    const safety = createHash("sha256")
      .update((process.env.APP_SESSION_SECRET || "solstone") + ":poslovodja:" + user.id)
      .digest("hex");
    const result = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        "OpenAI-Safety-Identifier": safety,
      },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 60 },
        session: {
          type: "realtime",
          model: "gpt-realtime-2.1",
          output_modalities: ["audio"],
          instructions,
          max_output_tokens: 360,
          audio: {
            input: {
              transcription: { model: "gpt-4o-mini-transcribe", language: languageCodes[language] },
              turn_detection: { type: "semantic_vad", eagerness: "medium", create_response: true, interrupt_response: true },
            },
            output: { voice: "echo" },
          },
        },
      }),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    if (!result.ok) {
      // Do not log key, session config, worker names or response body.
      console.error("Poslovodja Realtime token request rejected", result.status);
      return jsonError(result.status === 401 ? "OpenAI API key is invalid." :
        "OpenAI voice session is unavailable (status " + result.status + ").", 503);
    }
    const token = await result.json() as { value?: string; expires_at?: number };
    if (!token.value) return jsonError("OpenAI did not provide a voice session token.", 503);
    return NextResponse.json({ value: token.value, expires_at: token.expires_at },
      { headers: privateHeaders });
  } catch (error) {
    console.error("Poslovodja Realtime session setup failed",
      error instanceof Error ? error.name : "unknown");
    return jsonError("Glasovna veza trenutačno nije dostupna.", 503);
  }
}
