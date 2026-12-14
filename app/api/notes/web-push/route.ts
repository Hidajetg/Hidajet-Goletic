import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
import {allowedNoteWebPushEndpoint,noteVapidPublicKey,noteWebPushConfigured} from "../../../lib/note-web-push";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:NextRequest){
 const user=await getVerifiedAppUser();
 if(!user)return reply({error:"Prijava je istekla."},401);
 const endpoint=req.nextUrl.searchParams.get("endpoint");
 let enabled=false;
 if(endpoint&&allowedNoteWebPushEndpoint(endpoint)){
  const {data,error}=await db.from("solstone_note_web_push").select("id").eq("worker_id",Number(user.id)).eq("endpoint",endpoint).limit(1);
  if(error)throw error;
  enabled=!!data?.length;
 }
 return reply({supported:noteWebPushConfigured(),publicKey:noteVapidPublicKey(),enabled});
}
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();
 if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 if(!noteWebPushConfigured())return reply({error:"Web Push nije konfigurisan."},503);
 try{
  const {endpoint}=await req.json();
  if(typeof endpoint!=="string"||!allowedNoteWebPushEndpoint(endpoint))return reply({error:"Nepodržana push usluga."},400);
  const {error}=await db.from("solstone_note_web_push").upsert({
   endpoint,worker_id:Number(user.id),updated_at:new Date().toISOString(),
  },{onConflict:"endpoint"});
  if(error)throw error;
  return reply({ok:true});
 }catch(e){console.error("Notes WebPush registration failed",e);return reply({error:"Aktiviranje obavijesti nije uspjelo."},503);}
}
export async function DELETE(req:NextRequest){
 const user=await getVerifiedAppUser();
 if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 try{
  const {endpoint}=await req.json();
  if(typeof endpoint!=="string")return reply({error:"Neispravan zahtjev."},400);
  const {error}=await db.from("solstone_note_web_push").delete().eq("worker_id",Number(user.id)).eq("endpoint",endpoint);
  if(error)throw error;
  return reply({ok:true});
 }catch{return reply({error:"Odjava obavijesti nije uspjela."},503);}
}
