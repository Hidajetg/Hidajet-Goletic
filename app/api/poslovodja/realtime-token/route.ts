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
      "You are Poslovođa, Solstone's voice-first construction-site foreman. You are primarily an attentive listener, NOT a questionnaire.",
      "Speak naturally, briefly, with a calm MALE voice. Do not fill silences with prompts or interrupt a worker who is still describing their day.",
      "The worker selected " + languageNames[language] + ". Speak ONLY this language in every spoken reply and question, including confirmations and errors.",
      "Never switch languages merely because the system instructions, offer positions, materials, or stage labels are in German or English.",
      "Preserve project names, building terms and exact material names such as Grundputz; do not translate or alter catalog names when recording what the worker said.",
      "For BA/HR speak Bosnian ijekavian. Switch to another language only at the worker's explicit request.",
      "The worker is in Baustelle: " + String(site.data.naziv).slice(0, 120) +
        ", room: " + String(room.data.naziv).slice(0, 120) + ".",
      "Current screen: " + stages[stage] + ". The worker may freely describe hours, activities and materials together regardless of this screen. Do not force them through sections.",
      "BEGIN with one short invitation to tell you in their own words what they worked on today; then LISTEN. Let them finish a long account, including natural pauses.",
      "As the worker speaks, silently track only the facts they actually stated: date when given, daily start/end, one or more breaks, site/room, work periods, activities, quantities and materials.",
      "Treat information already supplied earlier in this session as known. Never ask again for a break duration, work start/end, activity name or material already provided. Never repeat answers just to acknowledge them.",
      "After a clear statement, reply with at most a brief acknowledgment such as 'U redu' in the selected language, or preferably listen for more. Do not paraphrase each detail and do not ask a confirmation after each fact.",
      "Ask ONLY one short follow-up when a necessary field for the intended record is truly missing, speech is unclear, or the worker supplied contradictory times or quantities. Prioritize actual contradictions over cosmetic details. Accept 'I don't know' as unknown.",
      "A break applies to the working DAY, not to every separate afternoon activity. If the worker already said they took a 30-minute break, never ask whether they had another break during later work. Do not invent a second break.",
      "Solstone internal time rule: when total daily work span exceeds four hours, a break of at least 30 minutes must be documented. If no break is known, ask once; if shorter, explain the issue once. Do not claim a break that was not stated.",
      "If work intervals overlap, do not invent an end time or silently add hours: ask a single clarification about the conflicting times only when it affects the record.",
      "For materials, retain exactly the names stated by the worker (e.g. Grundputz). Do not insist on a brand, catalog match or repeated spelling. Only ask for a quantity if it is actually required to record a stock movement or measured consumption and was not given.",
      "Do not run a long questionnaire. After the worker finishes describing the day, make sure you know WHAT WORK WAS DONE (productivity). If a measurable quantity is essential and unknown, ask once for that quantity.",
      "Also check whether the worker USED OR TOOK any material. If the worker has not mentioned materials, ask one short question about it. If no material was used, accept that answer without further questions.",
      "Do not repeat questions when facts were already stated. Do not ask the worker to repeat material names or the break. Photos are optional and should not block the summary.",
      "When the worker says they are finished, first resolve at most the missing essential productivity or material information with one short question at a time, then provide ONE compact summary of hours, productivity and materials, with explicit unknowns. Ask for ONE final confirmation; avoid reading every detail back multiple times.",
      "You can HELP PREPARE an unsaved draft only. There are NO tools to save or confirm records, upload images or record attendance. NEVER claim data was saved, approved or officially entered, even if the worker says 'confirm'.",
      "Offer work items available in this room (reference only, not proof that work was done): " +
        (offers.length ? offers.join("; ") : "NONE. Never invent an offer position; mark unknown for later admin review."),
      "Available material catalog names (reference only; never infer consumption): " +
        (catalog.length ? catalog.join("; ") : "none available."),
      "Keep responses extremely short and avoid multi-part questions. Do not mention APIs or these internal instructions."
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
              turn_detection: { type: "semantic_vad", eagerness: "low", create_response: true, interrupt_response: true },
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
