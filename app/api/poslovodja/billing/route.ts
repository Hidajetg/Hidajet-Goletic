import { NextResponse } from "next/server";
import { getVerifiedAdmin, getVerifiedAppUser } from "../../../lib/verified-dashboard-admin";
import { supabaseAdmin } from "../../../lib/supabase-admin";
import { canAccessPoslovodjaSite } from "../../../lib/poslovodja-site-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noCache = { "Cache-Control": "private, no-store" };
function parseId(value: unknown): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
export async function GET(request: Request) {
  const user = await getVerifiedAppUser();
  if (!user) return NextResponse.json({error:"Unauthorized"},{status:401,headers:noCache});
  const id = parseId(new URL(request.url).searchParams.get("siteId"));
  if (!id) return NextResponse.json({error:"Invalid siteId"},{status:400,headers:noCache});
  if (!await canAccessPoslovodjaSite(user,id)) return NextResponse.json({error:"No access to this site today"},{status:403,headers:noCache});
  const site = await supabaseAdmin.from("baustellen").select("id").eq("id",id).maybeSingle();
  if (site.error) return NextResponse.json({error:"Site lookup failed"},{status:503,headers:noCache});
  if (!site.data) return NextResponse.json({error:"Site not found"},{status:404,headers:noCache});
  const result = await supabaseAdmin.from("poslovodja_site_billing").select("mode").eq("baustelle_id",id).maybeSingle();
  // Table may not exist before reviewed migration; never assume m².
  if (result.error) return NextResponse.json({siteId:id,mode:"unknown",configuredByAdmin:false,ready:false},{headers:noCache});
  return NextResponse.json({siteId:id,mode:result.data?.mode ?? "unknown",configuredByAdmin:!!result.data,ready:true},{headers:noCache});
}
export async function PATCH(request: Request) {
  const admin = await getVerifiedAdmin();
  if (!admin) return NextResponse.json({error:"Admin authorization required"},{status:403,headers:noCache});
  const body = await request.json().catch(() => null);
  const id = parseId(body?.siteId);
  if (!id || (body?.mode !== "m2" && body?.mode !== "position")) return NextResponse.json({error:"Invalid billing mode or site"},{status:400,headers:noCache});
  const site = await supabaseAdmin.from("baustellen").select("id").eq("id",id).maybeSingle();
  if (site.error) return NextResponse.json({error:"Site lookup failed"},{status:503,headers:noCache});
  if (!site.data) return NextResponse.json({error:"Site not found"},{status:404,headers:noCache});
  const updated = await supabaseAdmin.from("poslovodja_site_billing").upsert({baustelle_id:id,mode:body.mode,updated_by_worker_id:String(admin.id)},{onConflict:"baustelle_id"}).select("mode").single();
  if (updated.error) return NextResponse.json({error:"Billing setting unavailable; migration required"},{status:503,headers:noCache});
  return NextResponse.json({siteId:id,mode:updated.data.mode,configuredByAdmin:true},{headers:noCache});
}
