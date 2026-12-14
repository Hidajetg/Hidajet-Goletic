import {randomUUID} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const BUCKET="solstone-user-notes";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const types:Record<string,{ext:string;kind:"image"|"audio"}>={
 "image/jpeg":{ext:"jpg",kind:"image"},"image/png":{ext:"png",kind:"image"},"image/webp":{ext:"webp",kind:"image"},
 "audio/webm":{ext:"webm",kind:"audio"},"audio/mp4":{ext:"m4a",kind:"audio"},"audio/mpeg":{ext:"mp3",kind:"audio"},
 "audio/ogg":{ext:"ogg",kind:"audio"},"audio/wav":{ext:"wav",kind:"audio"},"audio/x-wav":{ext:"wav",kind:"audio"}
};
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 try{
  const b=await req.json();const id=Number(b.noteId);
  if(!Number.isSafeInteger(id)||id<=0)return reply({error:"Neispravna napomena."},400);
  const {data:note,error:lookup}=await db.from("solstone_user_notes").select("id,worker_id,image_paths,audio_path").eq("id",id).maybeSingle();
  if(lookup||!note)return reply({error:"Napomena nije pronađena."},404);
  if(String(note.worker_id)!==user.id)return reply({error:"Samo autor može dodavati priloge."},403);
  const prefix="notes/"+user.id+"/"+id+"/";
  if(b.action==="start"){
   const type=String(b.contentType||"").split(";")[0].toLowerCase();
   const format=types[type];
   if(!format)return reply({error:"Nepodržan format slike ili zvuka."},400);
   if(format.kind==="image"&&(note.image_paths||[]).length>=5)return reply({error:"Najviše pet slika po napomeni."},400);
   const path=prefix+randomUUID()+"."+format.ext;
   const {data,error}=await db.storage.from(BUCKET).createSignedUploadUrl(path);
   if(error||!data?.token)throw error||Error("Signed upload");
   return reply({path,token:data.token,contentType:type});
  }
  if(b.action==="confirm"){
   const path=String(b.path||"");
   if(!path.startsWith(prefix)||!/^notes\/\d+\/\d+\/[0-9a-f-]{36}\.(jpg|png|webp|webm|m4a|mp3|ogg|wav)$/.test(path))return reply({error:"Nedozvoljen prilog."},400);
   const {data:info,error:infoError}=await db.storage.from(BUCKET).info(path);
   if(infoError||!info)return reply({error:"Prilog nije pronađen. Ponovi slanje."},400);
   const mime=String(info.contentType||"").split(";")[0].toLowerCase();
   const format=types[mime];
   if(!format||!(Number(info.size)>0)||Number(info.size)>15*1024*1024)return reply({error:"Neispravan format ili veličina priloga."},400);
   if(format.kind==="image"){
    const images:Array<string>=Array.isArray(note.image_paths)?note.image_paths:[];
    if(!images.includes(path)&&images.length>=5)return reply({error:"Najviše pet slika po napomeni."},400);
    const {error}=await db.from("solstone_user_notes").update({image_paths:images.includes(path)?images:[...images,path],updated_at:new Date().toISOString()}).eq("id",id);
    if(error)throw error;
   } else{
    const old=note.audio_path;
    const {error}=await db.from("solstone_user_notes").update({audio_path:path,updated_at:new Date().toISOString()}).eq("id",id);
    if(error)throw error;
    if(old&&old!==path)await db.storage.from(BUCKET).remove([old]);
   }
   return reply({ok:true});
  }
  return reply({error:"Nepoznata akcija."},400);
 }catch(e){console.error("Notes media",e);return reply({error:"Prilog nije moguće spremiti."},503);}
}
