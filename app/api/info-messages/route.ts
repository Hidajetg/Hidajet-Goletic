import {after,NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {isSameOriginChatMutation} from "../../lib/team-chat";
import {supabaseAdmin} from "../../lib/supabase-admin";
import {notifyNativeWorkers} from "../../lib/native-push";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const headers={"Cache-Control":"private, no-store"};
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
export async function GET(){
  const user=await getVerifiedAppUser();
  if(!user)return json({error:"Unauthorized"},401);
  const {data,error}=await supabaseAdmin.from("info_messages")
    .select("id,message,sender_id,sender_name,created_at")
    .or(`visible_to_all.eq.true,target_worker_id.eq.${user.id}`)
    .order("created_at",{ascending:false}).order("id",{ascending:false}).limit(100);
  if(error)return json({error:"Info unavailable"},503);
  return json({userId:user.id,messages:data??[]});
}
export async function POST(request:NextRequest){
  if(!isSameOriginChatMutation(request))return json({error:"Forbidden"},403);
  const user=await getVerifiedAppUser();
  if(!user)return json({error:"Unauthorized"},401);
  try{
    const body=await request.json();
    const message=typeof body.message==="string"?body.message.trim():"";
    const all=body.visible_to_all===true;
    const target=String(body.target_worker_id??"");
    if(!message||message.length>20000||(!all&&!/^\d{1,18}$/.test(target)))return json({error:"Invalid message"},400);
    if(!all){
      const {data,error}=await supabaseAdmin.from("workers").select("id").eq("id",target).eq("active",true).maybeSingle();
      if(error||!data)return json({error:"Recipient unavailable"},400);
    }
    const {data,error}=await supabaseAdmin.from("info_messages").insert({
      message,sender_id:Number(user.id),sender_name:user.name,visible_to_all:all,target_worker_id:all?null:Number(target),
    }).select("id").single();
    if(error)throw error;
    after(async()=>{
      try{
        if(all){
          const {data:workers,error}=await supabaseAdmin.from("workers").select("id").eq("active",true).limit(500);
          if(error)throw error;
          await notifyNativeWorkers((workers??[]).map(w=>String(w.id)),"chat");
        }else await notifyNativeWorkers([target],"chat");
      }catch{console.error("Info native notification failed");}
    });
    return json({id:data.id},201);
  }catch{console.error("Info message insert failed");return json({error:"Message could not be saved"},503);}
}
