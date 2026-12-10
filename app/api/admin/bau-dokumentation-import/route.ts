import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdmin } from "../../../lib/verified-dashboard-admin";
import { supabaseAdmin as db } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
type Kind = "photo" | "hours" | "regie" | "material" | "work";
type Item = { roomIds?: string[]; key: string; kind: Kind; name: string; detail: string; quantity?: number; unit?: string; photos?: {url:string; note:string}[] };
const text = (v: unknown) => String(v ?? "").trim();
const join = (...values: unknown[]) => values.map(text).filter(Boolean).join(" · ");
const number = (v: unknown) => v == null || v === "" || !Number.isFinite(Number(v)) ? undefined : Number(v);
const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
function midnight(day: string) {
  const offset = new Intl.DateTimeFormat("en-US", { timeZone:"Europe/Vienna", timeZoneName:"longOffset" }).formatToParts(new Date(day+"T00:00:00Z")).find(p=>p.type==="timeZoneName")?.value.replace("GMT","");
  return day+"T00:00:00"+(offset||"+00:00");
}
function bounds(day: string) {
  const next = new Date(day+"T00:00:00Z"); next.setUTCDate(next.getUTCDate()+1);
  return [midnight(day),midnight(next.toISOString().slice(0,10))];
}
async function all(query: (a:number,b:number)=>PromiseLike<{data:any[]|null;error:any}>) {
  const result:any[]=[];
  for(let a=0;a<10000;a+=500) {
    const r=await query(a,a+499); if(r.error) throw r.error;
    result.push(...(r.data||[])); if((r.data?.length||0)<500) return result;
  }
  throw Error("Zu viele Einträge. Bitte den Administrator kontaktieren.");
}
async function children(table:string, fields:string, ids:number[]) {
  const rows:any[]=[];
  for(let i=0;i<ids.length;i+=100) rows.push(...await all((a,b)=>db.from(table).select(fields).in("regiebericht_id",ids.slice(i,i+100)).order("id").range(a,b)));
  return rows;
}
function photo(url:unknown,note:unknown) {
  const value=text(url); return /^https:\/\//i.test(value)?[{url:value,note:text(note)}]:[];
}
async function sources(site:number,day:string):Promise<{items:Item[];rooms:{id:string;name:string}[]}> {
  const [lo,hi]=bounds(day);
  const rooms=await all((a,b)=>db.from("prostorije").select("id,naziv,name").eq("baustelle_id",site).order("id").range(a,b));
  const roomIds=rooms.map(r=>Number(r.id));
  // Include both direct site entries and entries attached through any room of this site.
  // Never pull an entry explicitly assigned to a different site.
  async function scoped(table:string, fields:string, timeColumn:string, timestamp:boolean, textIds=false) {
    const siteValue=textIds?String(site):site;
    const time=(q:any)=>timestamp?q.gte(timeColumn,lo).lt(timeColumn,hi):q.eq(timeColumn,day);
    const direct=await all((a,b)=>time(db.from(table).select(fields).eq("baustelle_id",siteValue)).order("id").range(a,b));
    const map=new Map(direct.map(row=>[String(row.id),row]));
    for(let i=0;i<roomIds.length;i+=100){
      const ids=roomIds.slice(i,i+100).map(id=>textIds?String(id):id);
      const rows=await all((a,b)=>time(db.from(table).select(fields).in("room_id",ids).is("baustelle_id",null)).order("id").range(a,b));
      for(const row of rows)map.set(String(row.id),row);
      if(textIds){
        const blank=await all((a,b)=>time(db.from(table).select(fields).in("room_id",ids).eq("baustelle_id","")).order("id").range(a,b));
        for(const row of blank)map.set(String(row.id),row);
      }
    }
    return [...map.values()];
  }
  const [photos,info,hrs,regie,material,work,notes] = await Promise.all([
    scoped("room_photos","id,room_id,room_name,worker_name,radnik,image_url,storage_path","created_at",true,true),
    scoped("baustelle_info_photos","id,room_id,photo_url,note","created_at",true),
    scoped("baustelle_hours","id,room_id,radnik,pocetak,kraj,pauza,sati,ukupno_sati,opis_posla,tip_unosa","datum",false),
    all((a,b)=>db.from("regieberichte").select("id,bericht_nr,ausgefuehrte_arbeiten,status").eq("baustelle_id",site).eq("datum",day).order("id").range(a,b)),
    scoped("material_change_events","id,room_id,room_name,material_name,unit,delta,total,kind,worker_name","created_at",true),
    scoped("produktivnost","id,room_id,radnik,pozicija,posao,opis_posla,kolicina,jedinica,napomena","datum",false),
    scoped("room_notes","id,room_id,tekst,radnik,file_url,file_name,file_type","created_at",true)
  ]);
  const names=new Map(rooms.map(r=>[String(r.id),text(r.naziv||r.name)]));
  const room=(id:unknown)=>names.get(String(id))||"";
  const ids=regie.map(r=>Number(r.id));
  const [rw,rp,rm,rr]=await Promise.all([
    children("regiebericht_workers","id,regiebericht_id,worker_name,stunden,bemerkung",ids),
    children("regiebericht_photos","id,regiebericht_id,photo_url,note",ids),
    children("regiebericht_materials","id,regiebericht_id,bezeichnung,menge,einheit",ids),
    children("regiebericht_rooms","id,regiebericht_id,room_id,room_name",ids)
  ]);
  const out:Item[]=[];
  const roomKeys=(id:unknown)=>id==null||id===""?[]:[String(id)];
  for(const p of photos) {
    const url=p.image_url||(p.storage_path?db.storage.from("room-photos").getPublicUrl(p.storage_path).data.publicUrl:"");
    const images=photo(url,""); if(images.length) out.push({key:"room-photo:"+p.id,kind:"photo",roomIds:roomKeys(p.room_id),name:text(p.room_name)||room(p.room_id)||"Baustellenfoto",detail:join(p.worker_name||p.radnik),photos:images});
  }
  for(const p of info) {const images=photo(p.photo_url,p.note);if(images.length)out.push({key:"info-photo:"+p.id,kind:"photo",roomIds:roomKeys(p.room_id),name:room(p.room_id)||"Baustelleninfo",detail:text(p.note),photos:images});}
  for(const p of notes){
    const type=text(p.file_type).toLowerCase();
    if(!(type==="image"||type==="bild"||type==="photo"||type.startsWith("image/")||/\.(jpe?g|png|webp|heic|gif|avif)$/i.test(text(p.file_name))))continue;
    const images=photo(p.file_url,p.tekst);if(images.length)out.push({key:"note-photo:"+p.id,kind:"photo",roomIds:roomKeys(p.room_id),name:room(p.room_id)||"Raumnotiz",detail:join(p.radnik,p.tekst),photos:images});
  }
  for(const h of hrs) {
    if(h.tip_unosa && text(h.tip_unosa).toUpperCase()!=="RAD")continue;
    out.push({key:"hours:"+h.id,kind:"hours",roomIds:roomKeys(h.room_id),name:text(h.radnik)||"Mitarbeiter",detail:join(room(h.room_id)||"Baustelle",h.pocetak&&h.kraj?text(h.pocetak)+"–"+text(h.kraj):"",h.pauza!=null?"Pause: "+text(Math.round(Number(h.pauza)*60))+" min":"",h.opis_posla),quantity:number(h.ukupno_sati??h.sati),unit:"h"});
  }
  for(const r of regie) {
    const workers=rw.filter(w=>String(w.regiebericht_id)===String(r.id));
    const materials=rm.filter(m=>String(m.regiebericht_id)===String(r.id));
    const images=rp.filter(p=>String(p.regiebericht_id)===String(r.id)).flatMap(p=>photo(p.photo_url,p.note));
    const reportRooms=rr.filter(x=>String(x.regiebericht_id)===String(r.id));
    out.push({key:"regie:"+r.id,kind:"regie",roomIds:[...new Set<string>(reportRooms.flatMap(x=>roomKeys(x.room_id)))],name:"Regiebericht Nr. "+text(r.bericht_nr),detail:join(reportRooms.map(x=>text(x.room_name)||room(x.room_id)).filter(Boolean).join(", "),r.ausgefuehrte_arbeiten,r.status,...workers.map(w=>join(w.worker_name,text(w.stunden)+" h",w.bemerkung)),...materials.map(m=>join(m.bezeichnung,text(m.menge)+" "+text(m.einheit)))),quantity:workers.length?workers.reduce((s,w)=>s+(number(w.stunden)??0),0):undefined,unit:"h",photos:images});
  }
  for(const m of material) {
    const snapshot=m.kind==="snapshot";
    out.push({key:"material:"+m.id,kind:"material",roomIds:roomKeys(m.room_id),name:text(m.material_name),detail:join(m.room_name,m.worker_name,snapshot?"Bestand (keine belegte Tagesmenge)":Number(m.delta)<0?"Korrektur / Abgang":""),quantity:number(snapshot?m.total:m.delta),unit:text(m.unit)});
  }
  for(const w of work) out.push({key:"work:"+w.id,kind:"work",roomIds:roomKeys(w.room_id),name:text(w.pozicija||w.posao||w.opis_posla)||"Leistung",detail:join(room(w.room_id),w.radnik,w.posao!==w.pozicija?w.posao:"",w.opis_posla,w.napomena),quantity:number(w.kolicina),unit:text(w.jedinica)});
  return {items:out,rooms:rooms.map(r=>({id:String(r.id),name:text(r.naziv||r.name)||"Raum "+r.id}))};
}
export async function GET(req:NextRequest) {
  if(!await getVerifiedAdmin())return reply({error:"Kein Administratorzugriff."},403);
  const site=Number(req.nextUrl.searchParams.get("siteId")),day=req.nextUrl.searchParams.get("date");
  if(!Number.isSafeInteger(site)||site<=0||day!==null&&!validDay(day))return reply({error:"Ungültige Baustelle oder Datum."},400);
  try {
    if(day)return reply(await sources(site,day));
    const rows=await all((a,b)=>db.from("bau_dokumentation_imports").select("dokumentation_id,dokument_datum,items,bau_dokumentation!inner(baustelle_id,dokument_datum)").eq("bau_dokumentation.baustelle_id",String(site)).order("dokumentation_id").range(a,b));
    return reply({snapshots:rows.filter(r=>r.dokument_datum===r.bau_dokumentation?.dokument_datum).map(({dokumentation_id,items})=>({dokumentation_id,items}))});
  }catch(error){console.error("Tagesbericht import",error);return reply({error:"Baustellendaten konnten nicht geladen werden."},503);}
}
export async function POST(req:NextRequest) {
  if(!await getVerifiedAdmin()||req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Kein Administratorzugriff."},403);
  try{
    const b=await req.json(),site=Number(b.siteId),id=Number(b.reportId),day=text(b.date);
    if(!Number.isSafeInteger(site)||site<=0||!Number.isSafeInteger(id)||id<=0||!validDay(day)||!Array.isArray(b.keys)||b.keys.length>2000||b.keys.some((k:unknown)=>typeof k!=="string"||k.length>150))return reply({error:"Ungültige Auswahl."},400);
    const report=await db.from("bau_dokumentation").select("id").eq("id",id).eq("baustelle_id",String(site)).eq("dokument_datum",day).maybeSingle();
    if(report.error)throw report.error;if(!report.data)return reply({error:"Tagesbericht nicht gefunden."},404);
    const old=await db.from("bau_dokumentation_imports").select("items,dokument_datum").eq("dokumentation_id",id).maybeSingle();if(old.error)throw old.error;
    const existing:Item[]=old.data?.dokument_datum===day&&Array.isArray(old.data.items)?old.data.items:[];
    const byKey=new Map(existing.map(x=>[x.key,x]));
    const keys=[...new Set<string>(b.keys)];
    if(keys.some(k=>!byKey.has(k)))for(const row of (await sources(site,day)).items)if(!byKey.has(row.key))byKey.set(row.key,row);
    const items=keys.map(k=>byKey.get(k));
    if(items.some(x=>!x))return reply({error:"Einträge wurden geändert. Bitte Auswahl neu laden."},409);
    const saved=await db.from("bau_dokumentation_imports").upsert({dokumentation_id:id,dokument_datum:day,items,updated_at:new Date().toISOString()});if(saved.error)throw saved.error;
    return reply({ok:true});
  }catch(error){console.error("Tagesbericht save import",error);return reply({error:"Import konnte nicht gespeichert werden."},503);}
}
