import {NextRequest, NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
import {normalizeUnit} from "../../../lib/offer-plan";
import {planContext} from "../../../lib/offer-plan-server";
import {allowedOfferSite} from "../../../lib/offer-plan-access";

export const dynamic = "force-dynamic";
const reply = (value:unknown,status=200) =>
 NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});

/**
 * Worker entry tied to one reviewed offer position. Never import an offer
 * as actual consumption: only this separate, confirmed entry records usage.
 */
export async function POST(req:NextRequest){
 const actor=await getVerifiedAppUser();
 if(!actor)return reply({error:"Prijava je istekla."},401);
 if(req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Nedozvoljen zahtjev."},403);
 try{
  const input=await req.json();
  const siteId=Number(input.siteId), roomId=Number(input.roomId);
  const positionIndex=Number(input.positionIndex), quantity=Number(input.quantity);
  const kind=input.kind;
  if(!Number.isSafeInteger(siteId)||siteId<=0||
     !Number.isSafeInteger(roomId)||roomId<=0||
     !Number.isSafeInteger(positionIndex)||positionIndex<0||
     !Number.isFinite(quantity)||quantity<=0||quantity>1000000||
     (kind!=="material"&&kind!=="work")){
   return reply({error:"Provjeri poziciju i količinu."},400);
  }
  const {data:site,error:siteError}=await db.from("baustellen").select("id,status").eq("id",siteId).maybeSingle();
  if(siteError||!site||(!actor.isAdmin&&site.status!=="Aktiv"))return reply({error:"Gradilište nije dostupno."},403);
  if(!await allowedOfferSite(siteId,actor))return reply({error:"Nemaš pristup unosima za ovo gradilište."},403);
  const ctx=await planContext(siteId);
  if(!ctx.sourceId||!ctx.rooms.some(r=>r.id===roomId))return reply({error:"Nema potvrđenog plana za prostoriju."},409);
  const candidates=ctx.plans.filter(p=>p.roomId===roomId&&p.kind===kind);
  const item=candidates[positionIndex];
  if(!item||!item.name.trim()||!item.unit.trim())return reply({error:"Plansku poziciju nije moguće pronaći."},404);
  const unit=normalizeUnit(item.unit);
  const linkedId=item.legacyId&&Number.isSafeInteger(item.legacyId)?item.legacyId:null;
  if(kind==="material"){
   // Only use the catalog article where units genuinely agree.
   const catalog=item.materialId?ctx.materials.find(m=>m.id===item.materialId):null;
   const useCatalog=!!catalog&&normalizeUnit(catalog.unit)===unit;
   const {data,error}=await db.from("room_material").insert({
    room_id:roomId,
    material_id:useCatalog?catalog.id:null,
    custom_naziv:useCatalog?null:item.name,
    custom_jedinica:useCatalog?null:unit,
    kolicina:quantity,
    ai_offer_material_plan_id:linkedId,
    entered_by_worker_id:actor.id,
    entered_by_worker_name:actor.name,
   }).select("id").single();
   if(error){console.error("Plan material entry",error);return reply({error:"Materijal nije spremljen."},503);}
   return reply({ok:true,id:data.id});
  }
  const date=String(input.date||new Date().toLocaleDateString("en-CA",{timeZone:"Europe/Vienna"}));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))return reply({error:"Neispravan datum."},400);
  const {data,error}=await db.from("produktivnost").insert({
   baustelle_id:siteId,room_id:roomId,datum:date,
   radnik:actor.name,pozicija:item.name,kolicina:quantity,jedinica:unit,
   napomena:"",ai_offer_work_plan_id:linkedId,
  }).select("id").single();
  if(error){console.error("Plan work entry",error);return reply({error:"Produktivnost nije spremljena."},503);}
  return reply({ok:true,id:data.id});
 }catch(e){console.error("Offer plan entry",e);return reply({error:"Unos trenutno nije dostupan."},503);}
}
