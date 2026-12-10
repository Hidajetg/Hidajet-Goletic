import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAdmin} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
export const dynamic="force-dynamic";
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
type ImportRow={key:string;kind:"photo"|"material"|"work";roomId:string;roomName:string;date:string;name:string;note:string;worker:string;quantity?:number;unit?:string;materialId?:number|null;url?:string};
async function readAll(query:(from:number,to:number)=>PromiseLike<{data:any[]|null;error:any}>){
 const rows:any[]=[];for(let start=0;start<10000;start+=500){const r=await query(start,start+499);if(r.error)throw r.error;rows.push(...(r.data||[]));if((r.data?.length||0)<500)return rows;}throw Error("Too many entries");
}
export async function GET(req:NextRequest){
 const user=await getVerifiedAdmin();if(!user)return reply({error:"forbidden"},403);
 const siteId=Number(req.nextUrl.searchParams.get("siteId"));if(!Number.isSafeInteger(siteId)||siteId<=0)return reply({error:"invalid"},400);
 try{
 const roomResult=await db.from("prostorije").select("id,naziv,name").eq("baustelle_id",siteId).limit(1000);
 if(roomResult.error)throw roomResult.error;
 const rooms=(roomResult.data||[]).map(r=>({id:String(r.id),name:String(r.naziv||r.name||r.id)}));
 const roomIds=rooms.map(r=>Number(r.id));
 const [photo,infoPhoto,roomMat,siteMat,work,catalog]=await Promise.all([
 readAll((a,b)=>db.from("room_photos").select("id,room_id,image_url,storage_path,worker_name,radnik,created_at").eq("baustelle_id",String(siteId)).order("id").range(a,b)),
 readAll((a,b)=>db.from("baustelle_info_photos").select("id,room_id,photo_url,note,created_at").eq("baustelle_id",siteId).order("id").range(a,b)),
 roomIds.length?readAll((a,b)=>db.from("room_material").select("id,room_id,material_id,custom_naziv,custom_jedinica,kolicina,created_at,entered_by_worker_name").in("room_id",roomIds).order("id").range(a,b)):Promise.resolve([]),
 readAll((a,b)=>db.from("baustelle_material").select("id,material_id,materijal,custom_naziv,custom_jedinica,jedinica,kolicina,created_at,entered_by_worker_name").eq("baustelle_id",siteId).order("id").range(a,b)),
 readAll((a,b)=>db.from("produktivnost").select("id,room_id,datum,radnik,pozicija,posao,opis_posla,kolicina,jedinica,napomena").eq("baustelle_id",siteId).order("id").range(a,b)),
 readAll((a,b)=>db.from("materials").select("id,naziv,naziv_de,jedinica").order("id").range(a,b))
 ]);
 const catalogMap=new Map(catalog.map(x=>[Number(x.id),x]));
 const roomName=(id:unknown)=>rooms.find(r=>r.id===String(id))?.name||"";
 const rows:ImportRow[]=[];
 for(const x of [...photo.map(x=>({...x,source:"room"})),...infoPhoto.map(x=>({...x,source:"info"}))]){
 const url=String(x.image_url||x.photo_url||(x.storage_path?db.storage.from("room-photos").getPublicUrl(x.storage_path).data.publicUrl:""));
 if(!url.startsWith("https://"))continue;
 rows.push({key:"photo:"+x.source+":"+x.id,kind:"photo",roomId:String(x.room_id||""),roomName:roomName(x.room_id),date:String(x.created_at||"").slice(0,10),name:roomName(x.room_id)||"Foto",note:String(x.note||""),worker:String(x.worker_name||x.radnik||""),url});
 }
 for(const x of [...roomMat.map(x=>({...x,source:"room"})),...siteMat.map(x=>({...x,source:"site"}))]){
 const m=catalogMap.get(Number(x.material_id));const name=String(x.custom_naziv||m?.naziv||m?.naziv_de||x.materijal||"").trim();if(!name||!Number.isFinite(Number(x.kolicina)))continue;
 rows.push({key:"material:"+x.source+":"+x.id,kind:"material",roomId:String(x.room_id||""),roomName:roomName(x.room_id),date:String(x.created_at||"").slice(0,10),name,unit:String(x.custom_jedinica||x.jedinica||m?.jedinica||""),quantity:Number(x.kolicina),materialId:x.material_id==null?null:Number(x.material_id),note:"",worker:String(x.entered_by_worker_name||"")});
 }
 for(const x of work){const name=String(x.pozicija||x.posao||x.opis_posla||"").trim();if(!name)continue;const description=[x.opis_posla,x.posao,x.napomena].filter(v=>v&&v!==name).join(" · ");rows.push({key:"work:"+x.id,kind:"work",roomId:String(x.room_id||""),roomName:roomName(x.room_id),date:String(x.datum||""),name,quantity:Number(x.kolicina||0),unit:String(x.jedinica||""),note:description,worker:String(x.radnik||"")});}
 return reply({rooms,rows:rows.sort((a,b)=>b.date.localeCompare(a.date))});
 }catch(e){console.error("Regie source",e);return reply({error:"load"},503)}
}
export async function POST(req:NextRequest){
 const user=await getVerifiedAdmin();if(!user||req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"forbidden"},403);
 try{
 const b=await req.json(),siteId=Number(b.siteId),manager=String(b.manager||"").trim();
 if(!Number.isSafeInteger(siteId)||siteId<=0||!manager||manager.length>1000)return reply({error:"invalid"},400);
 const site=await db.from("baustellen").select("id").eq("id",siteId).maybeSingle();if(site.error||!site.data)return reply({error:"site"},404);
 const existing=await db.from("baustelle_info").select("id,note_de,ansprechpartner").eq("baustelle_id",siteId).eq("type","ansprechpartner").is("room_id",null).order("created_at",{ascending:false}).limit(1).maybeSingle();if(existing.error)throw existing.error;
 const current=String(existing.data?.ansprechpartner||existing.data?.note_de||"").trim();
 if(current===manager)return reply({ok:true});
 const payload={note_de:manager,note_bs:manager,note_uz:manager,note_en:manager,ansprechpartner:manager};
 const result=existing.data?await db.from("baustelle_info").update(payload).eq("id",existing.data.id).eq("baustelle_id",siteId):await db.from("baustelle_info").insert({...payload,baustelle_id:siteId,room_id:null,type:"ansprechpartner",title_de:"Bauleiter / Ansprechpartner",title_bs:"Bauleiter / Kontakt osoba",title_uz:"Qurilish rahbari / aloqa",title_en:"Site manager / contact person"});
 if(result.error)throw result.error;return reply({ok:true});
 }catch(e){console.error("Regie manager",e);return reply({error:"save"},503)}
}
