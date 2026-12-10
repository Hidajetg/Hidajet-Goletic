import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAdmin} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin} from "../../../lib/supabase-admin";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(){
  if(!await getVerifiedAdmin())return reply({error:"Keine Berechtigung."},403);
  const {data,error}=await supabaseAdmin.from("worker_device_bindings").select("worker_id,device_label,registered_at");
  if(error)return reply({error:"Gerätestatus konnte nicht geladen werden."},503);
  return reply({devices:(data||[]).map(d=>({workerId:String(d.worker_id),label:d.device_label,registeredAt:d.registered_at}))});
}
export async function DELETE(req:NextRequest){
  if(req.headers.get("origin")!==req.nextUrl.origin||!await getVerifiedAdmin())return reply({error:"Keine Berechtigung."},403);
  let body:unknown;
  try{body=await req.json();}catch{return reply({error:"Ungültige Anfrage."},400);}
  const id=String((body as {workerId?:unknown}|null)?.workerId??"");
  if(!/^\d{1,15}$/.test(id)||Number(id)<=0)return reply({error:"Ungültige Mitarbeiter-ID."},400);
  const {data:worker,error:workerError}=await supabaseAdmin.from("workers").select("id,role").eq("id",id).maybeSingle();
  if(workerError)return reply({error:"Mitarbeiter konnte nicht geprüft werden."},503);
  if(!worker||String(worker.role).toLowerCase()!=="worker")return reply({error:"Mitarbeiter nicht gefunden."},404);
  const {error}=await supabaseAdmin.from("worker_device_bindings").delete().eq("worker_id",id);
  if(error)return reply({error:"Geräteregistrierung konnte nicht zurückgesetzt werden."},503);
  return reply({ok:true});
}
