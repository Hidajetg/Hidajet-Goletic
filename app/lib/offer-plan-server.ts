import {supabaseAdmin as db} from "./supabase-admin";
import {type PlanRow,type Room,type Material,normalizeUnit,norm} from "./offer-plan";
export async function planContext(siteId:number) {
 const [rooms,catalog,baseline,offers]=await Promise.all([
  db.from("prostorije").select("id,naziv,name").eq("baustelle_id",siteId).order("id").limit(1000),
  db.from("materials").select("id,naziv,naziv_de,jedinica,active").order("naziv").limit(1000),
  db.from("offer_material_plans").select("source_entry_id,materials").eq("baustelle_id",siteId).maybeSingle(),
  db.from("baustelle_ai_info").select("id,title").eq("baustelle_id",siteId).eq("status","published").eq("kind","angebot").order("created_at",{ascending:false}).limit(100)
 ]);
 for(const r of [rooms,catalog,baseline,offers])if(r.error)throw r.error;
 const roomList:Room[]=(rooms.data||[]).map(r=>({id:Number(r.id),name:String(r.naziv||r.name||r.id)}));
 const materials:Material[]=(catalog.data||[]).map(m=>({id:Number(m.id),name:String(m.naziv||m.naziv_de||m.id),unit:normalizeUnit(m.jedinica)}));
 let plans:PlanRow[]=[],sourceId:string|null=null;
 if(baseline.data){plans=(baseline.data.materials||[]) as PlanRow[];sourceId=baseline.data.source_entry_id;}
 else for(const offer of offers.data||[]){
  const [m,w]=await Promise.all([
   db.from("ai_offer_material_plans").select("id,room_id,source_position,material_name,planned_qty,unit").eq("baustelle_id",siteId).eq("offer_info_id",offer.id).limit(1000),
   db.from("ai_offer_work_plans").select("id,room_id,source_position,description_de,planned_qty,unit,translated_names").eq("baustelle_id",siteId).eq("offer_info_id",offer.id).limit(1000)
  ]);if(m.error||w.error)throw m.error||w.error;
  if(!m.data?.length&&!w.data?.length)continue;
  sourceId=offer.id;
  plans=[...(m.data||[]).map(x=>({position:String(x.source_position||""),roomId:Number(x.room_id),materialId:null,name:String(x.material_name),quantity:Number(x.planned_qty),unit:normalizeUnit(x.unit),kind:"material" as const,included:true,legacyId:Number(x.id)})),...(w.data||[]).map(x=>({position:String(x.source_position||""),roomId:Number(x.room_id),materialId:null,name:String(x.description_de),quantity:Number(x.planned_qty),unit:normalizeUnit(x.unit),kind:"work" as const,included:true,legacyId:Number(x.id),names:x.translated_names||{}}))];break;
 }
 return {rooms:roomList,materials,plans,sourceId};
}
type Actual={id:number;roomId:number;kind:"material"|"work";name:string;unit:string;quantity:number;materialId:number|null;planId:number|null;worker?:string;date?:string};
// Conservative product-code fallback; never merge different DB 70 shapes.
function productKey(name:string):string|null {
 const n=norm(name).replace(/ß/g,"ss");
 const codes=[...n.matchAll(/\b([a-z]{1,5})\s*(\d{1,4}[a-z]?)\b/g)].filter(m=>!["a","m","kg","l","stk","rolle","paket"].includes(m[1]));
 if(codes.length!==1)return null;
 const code=codes[0][1]+codes[0][2];
 const shape=/innen\s*eck|inneneck/.test(n)?"inner":/aussen\s*eck|ausseneck/.test(n)?"outer":/manschette/.test(n)?"collar":/dichtbandkleber/.test(n)?"adhesive":/dichtband/.test(n)?"band":/entkopp(?:e)?lungsbahn|abdichtungsbahn/.test(n)?"membrane":null;
 return shape?code+":"+shape:null;
}
export async function comparePlan(siteId:number,ctx:Awaited<ReturnType<typeof planContext>>,roomId?:number){
 const rooms=ctx.rooms.filter(r=>!roomId||r.id===roomId);if(!rooms.length)return {rows:[],unmatched:[]};
 const ids=rooms.map(r=>r.id), actual:Actual[]=[];
 for(let start=0;;start+=500){
  const [m,w]=await Promise.all([db.from("room_material").select("id,room_id,material_id,custom_naziv,custom_jedinica,kolicina,ai_offer_material_plan_id,entered_by_worker_name,created_at").in("room_id",ids).order("id").range(start,start+499),db.from("produktivnost").select("id,room_id,pozicija,posao,opis_posla,kolicina,jedinica,radnik,datum,ai_offer_work_plan_id").eq("baustelle_id",siteId).in("room_id",ids).order("id").range(start,start+499)]);
  if(m.error||w.error)throw m.error||w.error;
  for(const x of m.data||[]){const c=ctx.materials.find(y=>y.id===Number(x.material_id));actual.push({id:Number(x.id),roomId:Number(x.room_id),kind:"material",name:String(x.custom_naziv||c?.name||"—"),unit:normalizeUnit(x.custom_jedinica||c?.unit),quantity:Number(x.kolicina),materialId:x.material_id==null?null:Number(x.material_id),planId:x.ai_offer_material_plan_id==null?null:Number(x.ai_offer_material_plan_id),worker:x.entered_by_worker_name||"",date:String(x.created_at||"").slice(0,10)});}
  for(const x of w.data||[])actual.push({id:Number(x.id),roomId:Number(x.room_id),kind:"work",name:String(x.pozicija||x.posao||x.opis_posla||"—"),unit:normalizeUnit(x.jedinica),quantity:Number(x.kolicina),materialId:null,planId:x.ai_offer_work_plan_id==null?null:Number(x.ai_offer_work_plan_id),worker:x.radnik||"",date:x.datum||""});
  if((m.data?.length||0)<500&&(w.data?.length||0)<500)break;
  if(start>=19500)throw Error("Too many entries");
 }
 const rows=ctx.plans.filter(p=>ids.includes(Number(p.roomId)));
 const matched=new Map<number,Actual[]>(),unmatched:Actual[]=[];
 for(const a of actual){
  const eligible=rows.map((p,i)=>({p,i})).filter(({p})=>p.roomId===a.roomId&&p.kind===a.kind&&normalizeUnit(p.unit)===a.unit);
  const byLink=eligible.filter(({p})=>a.planId!==null&&p.legacyId===a.planId);
  const candidates=byLink.length?byLink:eligible.filter(({p})=>(a.materialId!==null&&p.materialId===a.materialId)||[p.name,...Object.values(p.names||{})].some(n=>norm(n)===norm(a.name)));
  const key=a.kind==="material"?productKey(a.name):null;
  const resolved=candidates.length===0&&key?eligible.filter(({p})=>p.materialId==null&&[p.name,...Object.values(p.names||{})].some(n=>productKey(n)===key)):candidates;
  if(resolved.length!==1){unmatched.push(a);continue;}
  const i=resolved[0].i;matched.set(i,[...(matched.get(i)||[]),a]);
 }
 return {rows:rows.map((p,i)=>{const entries=matched.get(i)||[];return {...p,roomName:rooms.find(r=>r.id===p.roomId)?.name||"",actual:entries.length?entries.reduce((s,a)=>s+a.quantity,0):null,entries}}),unmatched};
}
