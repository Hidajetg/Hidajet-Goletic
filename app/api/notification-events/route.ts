import { NextResponse } from "next/server";
import { getVerifiedAppUser } from "../../lib/verified-dashboard-admin";
import { currentViennaDate } from "../../lib/team-chat";
import { supabaseAdmin } from "../../lib/supabase-admin";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers={"Cache-Control":"private, no-store"};
const tables=["arbeitsinfo_tasks","arbeitsinfo_materials","arbeitsinfo_tiles","arbeitsinfo_tools","arbeitsinfo_files","arbeitsinfo_notes"] as const;
export async function GET(){
  const user=await getVerifiedAppUser();
  if(!user)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
  const {data:plans,error}=await supabaseAdmin.from("work_calendar").select("baustelle_id").eq("datum",currentViennaDate()).eq("worker_name",user.name);
  if(error)return NextResponse.json({error:"Calendar unavailable"},{status:503,headers});
  const ids=[...new Set((plans??[]).map(p=>p.baustelle_id).filter(Boolean))];
  if(!ids.length)return NextResponse.json({userId:user.id,events:[]},{headers});
  const since=new Date(Date.now()-120000).toISOString();
  const results=await Promise.all(tables.map(table=>supabaseAdmin.from(table).select("id,baustelle_id,created_at").in("baustelle_id",ids).gte("created_at",since).order("created_at",{ascending:false}).limit(100)));
  if(results.some(r=>r.error))return NextResponse.json({error:"Notifications unavailable"},{status:503,headers});
  const events=results.flatMap((r,i)=>(r.data??[]).map(row=>({id:tables[i]+":"+row.id,siteId:String(row.baustelle_id),createdAt:row.created_at})));
  return NextResponse.json({userId:user.id,events},{headers});
}
