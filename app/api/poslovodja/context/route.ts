import { NextResponse } from "next/server";
import { getVerifiedAppUser } from "../../../lib/verified-dashboard-admin";
import { canAccessPoslovodjaSite } from "../../../lib/poslovodja-site-access";
import { supabaseAdmin } from "../../../lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store" };

function positiveId(raw: string | null): number | null {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

/** Never return site plans, materials, or room data without verified access.
 * Read-only; no production writes or changes to existing app tables.
 */
export async function GET(request: Request) {
  try {
    const user = await getVerifiedAppUser();
    if (!user) return NextResponse.json({ error: "Prijava je istekla / Anmeldung erforderlich." }, { status: 401, headers: privateHeaders });

    const params = new URL(request.url).searchParams;
    const siteId = positiveId(params.get("siteId"));
    const roomId = positiveId(params.get("roomId"));
    if (!siteId || !roomId) return NextResponse.json({ error: "Invalid site/room ID" }, { status: 400, headers: privateHeaders });

    const permitted = await canAccessPoslovodjaSite(user, siteId);
    if (!permitted) return NextResponse.json({ error: "Nemaš pristup ovom gradilištu danas / Keine Berechtigung für diese Baustelle heute." }, { status: 403, headers: privateHeaders });

    const [site, room, materials, offers] = await Promise.all([
      supabaseAdmin.from("baustellen").select("id,naziv").eq("id", siteId).maybeSingle(),
      supabaseAdmin.from("prostorije").select("id,baustelle_id,naziv").eq("id", roomId).eq("baustelle_id", siteId).maybeSingle(),
      supabaseAdmin.from("materials").select("id,group_id,naziv,jedinica,naziv_de,naziv_ba,naziv_en,naziv_uz,active").eq("active", true).limit(501),
      supabaseAdmin.from("ai_offer_work_plans").select("id,baustelle_id,room_id,description_de,translated_names,unit,is_pauschal").eq("baustelle_id", siteId).limit(501),
    ]);
    if (site.error || room.error || materials.error || offers.error)
      return NextResponse.json({ error: "Poslovođa podaci nisu dostupni." }, { status: 503, headers: privateHeaders });
    if (!site.data || !room.data)
      return NextResponse.json({ error: "Baustelle ili prostorija nisu pronađene." }, { status: 404, headers: privateHeaders });
    // Avoid returning a silently truncated offer/catalog list.
    if (!materials.data || !offers.data || materials.data.length > 500 || offers.data.length > 500)
      return NextResponse.json({ error: "Previše stavki za siguran pregled." }, { status: 503, headers: privateHeaders });

    return NextResponse.json({
      site: site.data.naziv,
      room: room.data.naziv,
      materials: materials.data,
      offers: offers.data.filter(row => row.room_id === null || Number(row.room_id) === roomId),
    }, { headers: privateHeaders });
  } catch (error) {
    console.error("Poslovodja read-only context error", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Podaci nisu dostupni." }, { status: 503, headers: privateHeaders });
  }
}
