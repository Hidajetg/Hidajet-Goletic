import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
export const dynamic="force-dynamic";
const json=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const norm=(s:unknown)=>String(s||"").trim().replace(/\s+/g," ").toLocaleLowerCase("de-AT");
export async function GET(){
 const user=await getVerifiedAppUser();if(!user)return json({error:"login"},401);
 const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const [sites,schedule]=await Promise.all([db.from("baustellen").select("id,naziv,lokacija,opis,status").eq("status","Aktiv").order("id",{ascending:false}).limit(1000),db.from("work_calendar").select("id,worker_name,baustelle_id").eq("datum",date).order("id").limit(1000)]);
 if(sites.error||schedule.error||sites.data?.length===1000||schedule.data?.length===1000)return json({error:"load"},503);
 const rank=new Map<string,number>();for(const row of schedule.data||[]){if(!user.isAdmin&&norm(row.worker_name)!==norm(user.name))continue;const id=String(row.baustelle_id);if(!rank.has(id))rank.set(id,rank.size);}
 const rows=sites.data||[];if(!user.isAdmin)rows.sort((a,b)=>(rank.get(String(a.id))??Infinity)-(rank.get(String(b.id))??Infinity)||Number(b.id)-Number(a.id));
 return json({isAdmin:user.isAdmin,sites:rows,scheduled:[...rank.keys()]});
}
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user?.isAdmin)return json({error:"forbidden"},403);
 if(req.headers.get("origin")!==req.nextUrl.origin)return json({error:"forbidden"},403);
 let body;try{body=await req.json();}catch{return json({error:"invalid"},400);}
 const trim=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n):"";
 const name=trim(body?.naziv,250);if(!name)return json({error:"invalid"},400);
 const {error}=await db.from("baustellen").insert({naziv:name,lokacija:trim(body.lokacija,1000),opis:trim(body.opis,5000),status:"Aktiv"});
 return error?json({error:"save"},500):json({ok:true});
}