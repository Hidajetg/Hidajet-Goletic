import { after,NextRequest, NextResponse } from "next/server";
import { getVerifiedAppUser } from "../../lib/verified-dashboard-admin";
import { currentViennaDate,isSameOriginChatMutation } from "../../lib/team-chat";
import { supabaseAdmin } from "../../lib/supabase-admin";
import { notifyScheduledArbeitsinfo } from "../../lib/native-push-recipients";
import { nativePushConfigured } from "../../lib/native-push";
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

export async function POST(request:NextRequest){
  if(!isSameOriginChatMutation(request))return NextResponse.json({error:"Forbidden"},{status:403,headers});
  const user=await getVerifiedAppUser();
  if(!user?.isAdmin)return NextResponse.json({error:"Forbidden"},{status:403,headers});
  if(!nativePushConfigured())return NextResponse.json({error:"Push configuration unavailable"},{status:503,headers});
  try {
    const body=await request.json();
    const table=tables.find(t=>t===body.table);
    if(!table||!Array.isArray(body.ids))return NextResponse.json({error:"Invalid events"},{status:400,headers});
    const ids=[...new Set<string>(body.ids.filter((id:unknown):id is string=>typeof id==="string"&&/^\d{1,18}$/.test(id)))].slice(0,100);
    if(!ids.length)return NextResponse.json({error:"Invalid events"},{status:400,headers});
    const {data:rows,error}=await supabaseAdmin.from(table).select("id,baustelle_id").in("id",ids).gte("created_at",new Date(Date.now()-600000).toISOString());
    if(error)throw error;
    if(!rows?.length)return NextResponse.json({queued:0},{headers});
    const claims=rows.map(row=>({event_key:table+":"+row.id,site_id:row.baustelle_id}));
    const {data:claimed,error:claimError}=await supabaseAdmin.from("solstone_notification_claims").upsert(claims,{onConflict:"event_key",ignoreDuplicates:true}).select("site_id");
    if(claimError)throw claimError;
    const siteIds=[...new Set((claimed??[]).map(row=>String(row.site_id)))];
    if(siteIds.length)after(async()=>{for(const siteId of siteIds)await notifyScheduledArbeitsinfo(siteId,user.id);});
    return NextResponse.json({queued:siteIds.length},{headers});
  }catch{console.error("Arbeitsinfo push dispatch unavailable");return NextResponse.json({error:"Notification dispatch unavailable"},{status:503,headers});}
}
