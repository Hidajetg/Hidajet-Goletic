import { NextResponse } from "next/server";
import { getVerifiedAdmin } from "../../../lib/verified-dashboard-admin";
import { supabaseAdmin } from "../../../lib/supabase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = {"Cache-Control":"private, no-store"};
  if (!await getVerifiedAdmin()) return NextResponse.json({error:"Forbidden"},{status:403,headers});
  const {data,error} = await supabaseAdmin.from("worker_assignment_compliance").select("*,workers(name)");
  if(error) return NextResponse.json({error:"Unterlagen konnten nicht geladen werden."},{status:500,headers});
  return NextResponse.json({assignments:data||[]},{headers});
}
