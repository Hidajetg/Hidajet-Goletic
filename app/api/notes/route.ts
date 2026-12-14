import {NextRequest,NextResponse,after} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import {allowedOfferSite} from "../../lib/offer-plan-access";
import {notifyScheduledArbeitsinfo} from "../../lib/native-push-recipients";
import {translateAdminNote} from "../../lib/note-translations";
import {dispatchAdminNote} from "../../lib/note-broadcast";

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
 const {data:site,error}=await db.from("baustellen").select("id,status").eq("id",siteId).maybeSingle();
 if(error)throw error;
 // Site notes are a shared checklist for all logged-in active workers.
 return !!site&&(user.isAdmin||site.status==="Aktiv");
}
async function sites(user:{id:string;name:string;isAdmin:boolean}){
 const response=await db.from("baustellen").select("id,naziv,status").eq("status","Aktiv").limit(500);
 if(response.error)throw response.error;
 const active=response.data||[];
 if(!active.length)return [];
 const ids=active.map(s=>s.id);
 const [hours,notes,calendar]=await Promise.all([
  db.from("baustelle_hours").select("baustelle_id,worker_id,radnik,datum").in("baustelle_id",ids).gte("datum",new Date(Date.now()-120*86400000).toISOString().slice(0,10)).limit(5000),
  db.from("solstone_user_notes").select("baustelle_id,worker_id,created_at").in("baustelle_id",ids).gte("created_at",new Date(Date.now()-120*86400000).toISOString()).limit(5000),
  db.from("work_calendar").select("baustelle_id,worker_name,datum").in("baustelle_id",ids).gte("datum",new Date(Date.now()-120*86400000).toISOString().slice(0,10)).limit(5000),
 ]);
 if(hours.error||notes.error||calendar.error)throw hours.error||notes.error||calendar.error;
 const rank=new Map<number,number>();
 const add=(id:number,points:number)=>rank.set(id,(rank.get(id)||0)+points);
 const named=user.name.trim().toLocaleLowerCase("de-AT");
 for(const h of hours.data||[]){
  const id=Number(h.baustelle_id);
  add(id,1); // Overall use of active sites
  if(String(h.worker_id)===user.id||String(h.radnik||"").trim().toLocaleLowerCase("de-AT")===named)add(id,5);
 }
 for(const n of notes.data||[]){
  const id=Number(n.baustelle_id);
  add(id,1);if(String(n.worker_id)===user.id)add(id,2);
 }
 for(const c of calendar.data||[]){
  const id=Number(c.baustelle_id);
  add(id,1);if(String(c.worker_name||"").trim().toLocaleLowerCase("de-AT")===named)add(id,3);
 }
 return active.sort((a,b)=>(rank.get(Number(b.id))||0)-(rank.get(Number(a.id))||0)||String(a.naziv).localeCompare(String(b.naziv),"de-AT"));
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
  if(scope==="sites")return reply({sites:await sites(user),isAdmin:user.isAdmin});
  if(scope!=="private"&&scope!=="site"&&scope!=="all")return reply({error:"Nepoznat prikaz."},400);
  const siteId=Number(req.nextUrl.searchParams.get("siteId"));
  if(scope==="site"&&(!validId(siteId)||!await permission(siteId,user)))return reply({error:"Gradilište nije dostupno."},403);
  let query=db.from("solstone_user_notes").select("*").eq("scope",scope).order("created_at",{ascending:false}).limit(150);
  if(scope==="private")query=query.eq("worker_id",Number(user.id));
  if(scope==="site")query=query.eq("baustelle_id",siteId);
  const {data,error}=await query;if(error)throw error;
  let notes=(await Promise.all((data||[]).map(present))).map(n=>({...n,mine:String(n.worker_id)===user.id||user.isAdmin}));
  if(scope==="all"){
   const language=String(req.nextUrl.searchParams.get("lang")||"de");
   const lang=["ba","de","en","cz","uz"].includes(language)?language:"de";
   const ids=notes.map(n=>Number(n.id));
   const receipts=ids.length?await db.from("solstone_note_reads").select("note_id,read_at")
    .eq("worker_id",Number(user.id)).in("note_id",ids):{data:[],error:null};
   if(receipts.error)throw receipts.error;
   const byId=new Map((receipts.data||[]).map(r=>[Number(r.note_id),r.read_at]));
   notes=notes.map(n=>{
    const loc=n.translations?.[lang];
    const {translations,...rest}=n;
    return {...rest,title:loc?.title||n.title,body:loc?.body||n.body,read_at:byId.get(Number(n.id))||null};
   });
  }
  if(scope==="site"&&notes.length){
   const workerIds=[...new Set((data||[]).map(n=>Number(n.worker_id)))];
   const users=await db.from("workers").select("id,name").in("id",workerIds);
   const names=new Map((users.data||[]).map(w=>[Number(w.id),String(w.name)]));
   return reply({notes:notes.map(n=>({...n,author:names.get(Number(n.worker_id))||""}))});
  }
  return reply({notes});
 }catch(e){console.error("Notes read",e);return reply({error:"Napomene nisu dostupne."},503);}
}
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Neispravan zahtjev."},403);
 try{
  const body=await req.json();
  const scope=body.scope,siteId=body.siteId?Number(body.siteId):null;
  if(scope!=="site"&&scope!=="private"&&scope!=="all")return reply({error:"Odaberi vrstu napomene."},400);
  if(scope==="all"&&!user.isAdmin)return reply({error:"Samo administrator može poslati napomenu svima."},403);
  if(scope==="all"&&siteId)return reply({error:"Napomena svima nije vezana za jedno gradilište."},400);
  if(siteId&&(!validId(siteId)||!await permission(siteId,user)))return reply({error:"Gradilište nije dostupno."},403);
  if(scope==="site"&&!siteId)return reply({error:"Za napomenu gradilišta odaberi Baustelle."},400);
  const title=text(body.title,180),description=text(body.body,10000);
  if(!title&&!description&&!body.hasMedia)return reply({error:"Unesi tekst ili dodaj glas odnosno sliku."},400);
  // Broadcasts are translated before any message becomes visible or is dispatched.
  // Never publish an incompletely translated message as if it were localized.
  if(scope==="all"&&(!description||description.length>1800||title.length>120)){
   return reply({error:"Za napomenu svima napiši tekst (najviše 1800 znakova) i naslov do 120 znakova."},400);
  }
  const translations=scope==="all"?await translateAdminNote(title,description):null;
  const remindAt=scope==="private"&&body.remind?viennaReminder(body.reminderDate,body.reminderTime):null;
  const {data,error}=await db.from("solstone_user_notes").insert({
   scope,worker_id:Number(user.id),baustelle_id:siteId,title,body:description,
   remind_at:remindAt,translations:translations||{},
   broadcast_at:scope==="all"?new Date().toISOString():null,
  }).select("*").single();
  if(error)throw error;
  if(scope==="site"&&siteId)after(()=>notifyScheduledArbeitsinfo(String(siteId),user.id));
  if(scope==="all"&&translations)after(async()=>{
   try{await dispatchAdminNote(translations,user.id);}
   catch(e){console.error("Admin notes push dispatch failed",e);}
  });
  return reply({note:await present(data)},201);
 }catch(e){console.error("Notes create",e);
  if(e instanceof Error&&/prijevod|AI|prevod|translation/i.test(e.message))return reply({error:e.message},503);
  return reply({error:e instanceof Error&&/Datum|Vrijeme|Odaberi drugo/.test(e.message)?e.message:"Napomena nije spremljena."},400);
 }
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
  if(note.scope==="all"){
   if(b.action==="ack"){
    const {error}=await db.from("solstone_note_reads").upsert({
     note_id:id,worker_id:Number(user.id),read_at:new Date().toISOString()
    },{onConflict:"note_id,worker_id"});
    if(error)throw error;
    return reply({ok:true});
   }
   return reply({error:"Poslane napomene nije moguće uređivati. Objavi novu ili obriši staru."},403);
  }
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
  if(note.scope==="all"&&!user.isAdmin)return reply({error:"Samo administrator može obrisati zajedničku napomenu."},403);
  if(note.scope==="site"&&(!await permission(Number(note.baustelle_id),user)||(!own(note,user)&&!user.isAdmin)))return reply({error:"Samo autor može obrisati napomenu."},403);
  const {error}=await db.from("solstone_user_notes").delete().eq("id",id);
  if(error)throw error;
  const paths=[...(Array.isArray(note.image_paths)?note.image_paths:[]),...(note.audio_path?[note.audio_path]:[])];
  if(paths.length)after(async()=>{await db.storage.from(BUCKET).remove(paths);});
  return reply({ok:true});
 }catch(e){console.error("Notes delete",e);return reply({error:"Brisanje nije uspjelo."},503);}
}
