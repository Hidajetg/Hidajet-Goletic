import {NextRequest,NextResponse,after} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import {allowedOfferSite} from "../../lib/offer-plan-access";
import {notifyScheduledArbeitsinfo} from "../../lib/native-push-recipients";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const BUCKET="solstone-user-notes";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const validId=(v:unknown)=>Number.isSafeInteger(Number(v))&&Number(v)>0;
const text=(v:unknown,max:number)=>String(v??"").trim().slice(0,max);
const own=(record:any,user:{id:string;isAdmin:boolean})=>String(record.worker_id)===user.id;
function viennaReminder(date:unknown,time:unknown):string|null{
 if(!date&&!time)return null;
 const d=String(date||""),t=String(time||"07:00");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error("Datum ili vrijeme podsjetnika nije ispravno.");
 const guessed=Date.parse(d+"T"+t+":00Z");
 if(!Number.isFinite(guessed)||new Date(guessed).toISOString().slice(0,10)!==d)throw Error("Neispravan datum.");
 const formatter=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const parts=Object.fromEntries(formatter.formatToParts(new Date(guessed)).map(p=>[p.type,p.value]));
 const localUTC=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute));
 const result=new Date(guessed-(localUTC-guessed));
 const finalParts=Object.fromEntries(formatter.formatToParts(result).map(p=>[p.type,p.value]));
 if([finalParts.year,finalParts.month,finalParts.day].join("-")!==d||[finalParts.hour,finalParts.minute].join(":")!==t)throw Error("Odaberi drugo vrijeme za ovaj datum.");
 if(result.getTime()<Date.now()-60000)throw Error("Vrijeme podsjetnika mora biti u budućnosti.");
 return result.toISOString();
}
async function permission(siteId:number,user:{id:string;name:string;isAdmin:boolean}){
 return await allowedOfferSite(siteId,user);
}
async function sites(user:{id:string;name:string;isAdmin:boolean}){
 if(user.isAdmin){
  const res=await db.from("baustellen").select("id,naziv,status").order("naziv").limit(500);
  if(res.error)throw res.error;
  return res.data||[];
 }
 const [calendar,hours,hoursByName]=await Promise.all([
  db.from("work_calendar").select("baustelle_id").ilike("worker_name",user.name).limit(3000),
  db.from("baustelle_hours").select("baustelle_id").eq("worker_id",user.id).limit(3000),
  db.from("baustelle_hours").select("baustelle_id").ilike("radnik",user.name).limit(3000),
 ]);
 if(calendar.error||hours.error||hoursByName.error)throw calendar.error||hours.error||hoursByName.error;
 const ids=[...new Set([...(calendar.data||[]),...(hours.data||[]),...(hoursByName.data||[])].map(r=>Number(r.baustelle_id)).filter(n=>Number.isSafeInteger(n)&&n>0))];
 if(!ids.length)return[];
 const response=await db.from("baustellen").select("id,naziv,status").in("id",ids.slice(0,500)).order("naziv");
 if(response.error)throw response.error;
 return response.data||[];
}
async function present(note:any){
 const paths=Array.isArray(note.image_paths)?note.image_paths:[];
 const imageUrls=await Promise.all(paths.slice(0,5).map(async(path:string)=>{
  const {data}=await db.storage.from(BUCKET).createSignedUrl(path,3600);
  return data?.signedUrl||null;
 }));
 const audio=note.audio_path?await db.storage.from(BUCKET).createSignedUrl(note.audio_path,3600):null;
 const {image_paths,audio_path,...rest}=note;
 return {...rest,images:imageUrls.filter(Boolean),audioUrl:audio?.data?.signedUrl||null};
}
export async function GET(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"Prijava je istekla."},401);
 const scope=req.nextUrl.searchParams.get("scope")||"private";
 try{
  if(scope==="sites")return reply({sites:await sites(user)});
  if(scope!=="private"&&scope!=="site")return reply({error:"Nepoznat prikaz."},400);
  const siteId=Number(req.nextUrl.searchParams.get("siteId"));
  if(scope==="site"&&(!validId(siteId)||!await permission(siteId,user)))return reply({error:"Gradilište nije dostupno."},403);
  let query=db.from("solstone_user_notes").select("*").eq("scope",scope).order("created_at",{ascending:false}).limit(150);
  query=scope==="private"?query.eq("worker_id",Number(user.id)):query.eq("baustelle_id",siteId);
  const {data,error}=await query;if(error)throw error;
  return reply({notes:await Promise.all((data||[]).map(present))});
 }catch(e){console.error("Notes read",e);return reply({error:"Napomene nisu dostupne."},503);}
}
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 try{
  const body=await req.json();
  const scope=body.scope,siteId=body.siteId?Number(body.siteId):null;
  if(scope!=="site"&&scope!=="private")return reply({error:"Odaberi vrstu napomene."},400);
  if(siteId&&(!validId(siteId)||!await permission(siteId,user)))return reply({error:"Gradilište nije dostupno."},403);
  if(scope==="site"&&!siteId)return reply({error:"Za napomenu gradilišta odaberi Baustelle."},400);
  const title=text(body.title,180),description=text(body.body,10000);
  if(!title&&!description&&!body.hasMedia)return reply({error:"Unesi tekst ili dodaj glas odnosno sliku."},400);
  const remindAt=scope==="private"&&body.remind?viennaReminder(body.reminderDate,body.reminderTime):null;
  const {data,error}=await db.from("solstone_user_notes").insert({
   scope,worker_id:Number(user.id),baustelle_id:siteId,title,body:description,
   remind_at:remindAt,
  }).select("*").single();
  if(error)throw error;
  if(scope==="site"&&siteId)after(()=>notifyScheduledArbeitsinfo(String(siteId),user.id));
  return reply({note:await present(data)},201);
 }catch(e){console.error("Notes create",e);return reply({error:e instanceof Error&&/Datum|Vrijeme|Odaberi drugo/.test(e.message)?e.message:"Napomena nije spremljena."},400);}
}
export async function PATCH(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 try{
  const b=await req.json(),id=Number(b.id);
  if(!validId(id))return reply({error:"Neispravna napomena."},400);
  const {data:note,error:lookupError}=await db.from("solstone_user_notes").select("*").eq("id",id).maybeSingle();
  if(lookupError||!note)return reply({error:"Napomena nije pronađena."},404);
  if(note.scope==="private"&&!own(note,user))return reply({error:"Privatna napomena nije dostupna."},403);
  if(note.scope==="site"&&!await permission(Number(note.baustelle_id),user))return reply({error:"Napomena gradilišta nije dostupna."},403);
  const change:any={updated_at:new Date().toISOString()};
  if(b.action==="ack"){
   if(note.scope!=="private")return reply({error:"Neispravan zahtjev."},400);
   change.acknowledged_at=new Date().toISOString();
  } else if(b.action==="complete"){
   if(note.scope!=="site")return reply({error:"Neispravan zahtjev."},400);
   change.completed_at=b.done?new Date().toISOString():null;
  } else if(b.action==="edit"){
   if(!own(note,user)&&!user.isAdmin)return reply({error:"Samo autor uređuje napomenu."},403);
   change.title=text(b.title,180);change.body=text(b.body,10000);
   if(!change.title&&!change.body&&!note.audio_path&&!(note.image_paths||[]).length)return reply({error:"Unesi sadržaj napomene."},400);
   if(note.scope==="private"){
    const site=b.siteId?Number(b.siteId):null;
    if(site&&(!validId(site)||!await permission(site,user)))return reply({error:"Gradilište nije dostupno."},403);
    change.baustelle_id=site;
    change.remind_at=b.remind?viennaReminder(b.reminderDate,b.reminderTime):null;
    change.reminded_at=null;change.acknowledged_at=null;
   }
  }else return reply({error:"Nepoznata akcija."},400);
  const {data,error}=await db.from("solstone_user_notes").update(change).eq("id",id).select("*").single();
  if(error)throw error;
  return reply({note:await present(data)});
 }catch(e){console.error("Notes update",e);return reply({error:e instanceof Error&&/Datum|Vrijeme|Odaberi drugo/.test(e.message)?e.message:"Promjena nije spremljena."},400);}
}
export async function DELETE(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 const id=Number(req.nextUrl.searchParams.get("id"));if(!validId(id))return reply({error:"Neispravna napomena."},400);
 try{
  const {data:note}=await db.from("solstone_user_notes").select("*").eq("id",id).maybeSingle();
  if(!note)return reply({error:"Napomena nije pronađena."},404);
  if(note.scope==="private"&&!own(note,user))return reply({error:"Ova napomena nije tvoja."},403);
  if(note.scope==="site"&&(!await permission(Number(note.baustelle_id),user)||(!own(note,user)&&!user.isAdmin)))return reply({error:"Samo autor može obrisati napomenu."},403);
  const {error}=await db.from("solstone_user_notes").delete().eq("id",id);
  if(error)throw error;
  const paths=[...(Array.isArray(note.image_paths)?note.image_paths:[]),...(note.audio_path?[note.audio_path]:[])];
  if(paths.length)after(async()=>{await db.storage.from(BUCKET).remove(paths);});
  return reply({ok:true});
 }catch(e){console.error("Notes delete",e);return reply({error:"Brisanje nije uspjelo."},503);}
}
