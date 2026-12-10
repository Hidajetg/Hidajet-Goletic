import { NextResponse } from "next/server";
import { getVerifiedAppUser } from "../../lib/verified-dashboard-admin";
import { supabaseAdmin } from "../../lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return NextResponse.json({error:"FORBIDDEN"}, {status:403});
    const user = await getVerifiedAppUser();
    if (!user) return NextResponse.json({error:"UNAUTHORIZED"}, {status:401});
    const payload = await request.json();
    const row = Array.isArray(payload) && payload.length === 1 ? payload[0] : payload;
    if (!row || typeof row !== "object" || Array.isArray(row))
      return NextResponse.json({error:"INVALID_ENTRY"}, {status:400});
    const kind = String(row.tip_unosa || "RAD").toUpperCase();
    if (!["RAD","GODISNJI","GODIŠNJI","BOLOVANJE","PRAZNIK"].includes(kind))
      return NextResponse.json({error:"INVALID_ENTRY"}, {status:400});
    const date = String(row.datum || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)
      return NextResponse.json({error:"INVALID_DATE"}, {status:400});
    const end = String(row.kraj || "");
    if (kind === "RAD") {
      const start = String(row.pocetak || "");
      if (![start,end].every(t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)))
        return NextResponse.json({error:"INVALID_TIME"}, {status:400});
      if (!user.isAdmin) {
        const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(Date.now()+15*60*1000)).map(p=>[p.type,p.value]));
        const limit = parts.year+"-"+parts.month+"-"+parts.day+"T"+parts.hour+":"+parts.minute;
        if (date+"T"+end > limit)
          return NextResponse.json({error:"WORK_TIME_FUTURE"}, {status:400});
      }
    }
    const name = user.isAdmin ? String(row.radnik || "").trim() : user.name;
    if (!name) return NextResponse.json({error:"INVALID_WORKER"}, {status:400});
    // Explicit allowlist prevents callers from injecting arbitrary DB columns.
    const fields = ["baustelle_id","room_id","pocetak","kraj","pauza","ukupno_sati","sati","prekovremeni","opis_posla","productivity_hours_at_save","productivity_difference_accepted","productivity_difference_accepted_at"];
    const safe: Record<string, unknown> = {};
    for (const key of fields) if (Object.prototype.hasOwnProperty.call(row,key)) safe[key] = row[key];
    const {data,error} = await supabaseAdmin.from("baustelle_hours").insert({...safe,radnik:name,datum:date,tip_unosa:kind}).select("id").single();
    if (error) return NextResponse.json({error:error.message}, {status:400});
    return NextResponse.json({data});
  } catch (error) {
    console.error("Save hours failed",error);
    return NextResponse.json({error:"SAVE_FAILED"}, {status:500});
  }
}
