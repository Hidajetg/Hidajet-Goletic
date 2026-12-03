import {NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin} from "../../../lib/supabase-admin";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers={"Cache-Control":"private, no-store"};
export async function GET(){
  const user=await getVerifiedAppUser();
  if(!user)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
  const {data,error}=await supabaseAdmin.from("info_messages")
    .select("id,message,sender_name,created_at,target_worker_id,visible_to_all")
    .or("visible_to_all.eq.true,target_worker_id.eq."+user.id)
    .order("created_at",{ascending:false});
  if(error)return NextResponse.json({error:"Inbox unavailable"},{status:503,headers});
  return NextResponse.json({messages:data??[]},{headers});
}
