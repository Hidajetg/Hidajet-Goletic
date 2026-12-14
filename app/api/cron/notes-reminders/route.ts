import {timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
import {notifyNativeWorkers} from "../../../lib/native-push";
import {notifyNoteWebPush} from "../../../lib/note-web-push";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
function authorized(req:NextRequest){
 const secret=process.env.WHATSAPP_CRON_SECRET;
 const auth=req.headers.get("authorization")||"";
 if(!secret||secret.length<24||!auth.startsWith("Bearer "))return false;
 const a=Buffer.from(auth.slice(7)),b=Buffer.from(secret);
 return a.length===b.length&&timingSafeEqual(a,b);
}
/** Called by Supabase pg_cron; pushes only generic text, no private note contents. */
export async function GET(req:NextRequest){
 if(!authorized(req))return reply({error:"Forbidden"},403);
 const now=new Date(),earliest=new Date(now.getTime()-86400000).toISOString();
 const retryBefore=new Date(now.getTime()-15*60000).toISOString();
 try{
  const result=await db.from("solstone_user_notes")
   .select("id,worker_id")
   .eq("scope","private").lte("remind_at",now.toISOString()).gte("remind_at",earliest)
   .is("reminded_at",null).is("acknowledged_at",null)
   .or("reminder_last_attempt_at.is.null,reminder_last_attempt_at.lt."+retryBefore)
   .order("remind_at",{ascending:true}).limit(150);
  if(result.error)throw result.error;
  const byUser=new Map<string,number[]>();
  for(const n of result.data||[]){
   const key=String(n.worker_id);
   byUser.set(key,[...(byUser.get(key)||[]),Number(n.id)]);
  }
  let delivered=0;
  let attempted=0;
  for(const [workerId,ids] of byUser){
   const [native,web]=await Promise.all([notifyNativeWorkers([workerId],"reminder","notes"),notifyNoteWebPush(workerId)]);
   const sent=native+web;
   const payload:any={reminder_last_attempt_at:now.toISOString()};
   if(sent>0){payload.reminded_at=now.toISOString();delivered+=ids.length;}
   const {error}=await db.from("solstone_user_notes").update(payload).in("id",ids)
    .is("reminded_at",null).is("acknowledged_at",null);
   if(error)throw error;
   attempted+=ids.length;
  }
  return reply({ok:true,attempted,delivered});
 }catch(e){console.error("Notes reminder cron failed",e);return reply({error:"Reminder dispatch unavailable."},503);}
}
