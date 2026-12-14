import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAdmin} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
import {parseOfferPlan,normalizeUnit,type PlanRow} from "../../../lib/offer-plan";
import {planContext} from "../../../lib/offer-plan-server";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:NextRequest){
 const user=await getVerifiedAdmin();if(!user||req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Samo administrator."},403);
 try{
 const b=await req.json();if(!/^[0-9a-f-]{36}$/i.test(String(b.entryId||"")))return reply({error:"Neispravan nacrt."},400);
 const {data:entry,error}=await db.from("baustelle_ai_info").select("id,baustelle_id,kind,source_text").eq("id",b.entryId).maybeSingle();
 if(error||!entry||entry.kind!=="angebot")return reply({error:"Ponuda nije pronađena."},404);
 const siteId=Number(entry.baustelle_id),ctx=await planContext(siteId);
 if(b.action==="preview")return reply({
 rows:ctx.sourceId?ctx.plans:parseOfferPlan(entry.source_text||"",ctx.rooms,ctx.materials),
 rooms:ctx.rooms,materials:ctx.materials,locked:!!ctx.sourceId,sourceId:ctx.sourceId,
 lockedByAnotherOffer:!!ctx.sourceId&&ctx.sourceId!==entry.id
});
 if(b.action!=="confirm"||!Array.isArray(b.rows)||!b.rows.length||b.rows.length>300)return reply({error:"Neispravan plan."},400);
 if(ctx.sourceId)return reply({error:"Ponuda je već zaključana. Postojeći plan se ne mijenja."},409);
 const rows:PlanRow[]=[];const keys=new Set<string>();
 const parsedSource=parseOfferPlan(entry.source_text||"",ctx.rooms,ctx.materials);
 const original=new Map(parsedSource.filter(x=>x.sourceKey!=null).map(x=>[x.sourceKey!,x]));
 const portions=new Map<string,number>();
 for(const x of b.rows){
  const roomId=Number(x.roomId),materialId=x.materialId==null?null:Number(x.materialId),name=String(x.name||"").trim(),position=String(x.position||"").trim(),unit=String(x.unit||"").trim(),quantity=Number(x.quantity);
  if(!ctx.rooms.some(r=>r.id===roomId)||!name||name.length>300||position.length>40||!unit||unit.length>30||!Number.isFinite(quantity)||quantity<=0||quantity>1e8||!["material","work"].includes(x.kind)||(materialId!==null&&!ctx.materials.some(m=>m.id===materialId)))return reply({error:"Provjeri prostoriju, vrstu, artikl, količinu i jedinicu."},400);
  const sourceKey=x.sourceKey==null?undefined:String(x.sourceKey);
  if(sourceKey!==undefined){
   const src=original.get(sourceKey);
   if(!src||src.position!==position||normalizeUnit(src.unit)!==normalizeUnit(unit))return reply({error:"Pozicija ili jedinica više ne odgovara izvornoj ponudi."},400);
   const next=(portions.get(sourceKey)||0)+quantity;
   if(next>src.quantity+0.001)return reply({error:"Pozicija "+position+" premašuje izvornu količinu ponude."},400);
   portions.set(sourceKey,next);
  }
  const key=JSON.stringify([roomId,x.kind,position,name,unit]);if(keys.has(key))return reply({error:"Duplirana stavka u istoj prostoriji."},400);keys.add(key);
  rows.push({roomId,materialId:x.kind==="material"?materialId:null,name,position,unit,quantity,kind:x.kind,included:true,sourceKey,sourceQuantity:sourceKey!==undefined?original.get(sourceKey)!.quantity:undefined});
 }
 const saved=await db.from("offer_material_plans").insert({baustelle_id:siteId,source_entry_id:entry.id,materials:rows,confirmed_by:user.name});
 if(saved.error)return reply({error:saved.error.code==="23505"?"Plan je već zaključan.":"Plan nije spremljen."},409);
 return reply({ok:true});
 }catch(e){console.error("Offer plan",e);return reply({error:"Plan trenutno nije dostupan."},503)}
}
