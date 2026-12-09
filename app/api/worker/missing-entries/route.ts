import { NextResponse } from "next/server";
import { getVerifiedAppUser } from "../../../lib/verified-dashboard-admin";
import { supabaseAdmin as db } from "../../../lib/supabase-admin";
export const dynamic = "force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const norm=(v:unknown)=>String(v??"").trim().toLowerCase();
export async function GET(){
 const user=await getVerifiedAppUser();
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 if(user.isAdmin)return NextResponse.json({alerts:[]},{headers});
 const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 // Global reset of worker reminders; historical records remain unchanged.
 const reminderStart="2026-12-09";
 const lookbackStart=new Date(Date.parse(today+"T12:00:00Z")-14*86400000).toISOString().slice(0,10);
 const start=lookbackStart<reminderStart?reminderStart:lookbackStart;
 if(start>=today)return NextResponse.json({userId:user.id,alerts:[]},{headers});
 const [plans,hours,prod,holidays]=await Promise.all([
 db.from("work_calendar").select("datum,worker_name,baustelle_id").gte("datum",start).lt("datum",today).limit(10000),
 db.from("baustelle_hours").select("datum,worker_id,radnik,baustelle_id,tip_unosa").gte("datum",start).lt("datum",today).limit(10000),
 db.from("produktivnost").select("datum,radnik,baustelle_id").gte("datum",start).lt("datum",today).limit(10000),
 db.from("austrian_public_holidays").select("holiday_date").gte("holiday_date",start).lt("holiday_date",today)]);
 if([plans,hours,prod,holidays].some(r=>r.error))return NextResponse.json({error:"Unavailable"},{status:503,headers});
 const names=new Set([norm(user.name)]);
 if(names.has("ramiz")||names.has("ramiz suvankulov")){names.add("ramiz");names.add("ramiz suvankulov");}
 const ownHours=(hours.data??[]).filter(h=>String(h.worker_id)===user.id||(h.worker_id==null&&names.has(norm(h.radnik))));
 const ownProd=(prod.data??[]).filter(p=>names.has(norm(p.radnik)));
 const expected=new Map<string,{date:string,siteId:number}>();
 for(const p of (plans.data??[]).filter(p=>names.has(norm(p.worker_name))))if(p.baustelle_id!=null)expected.set(p.datum+":"+p.baustelle_id,{date:p.datum,siteId:p.baustelle_id});
 for(const h of ownHours)if(norm(h.tip_unosa||"RAD")==="rad"&&h.baustelle_id!=null)expected.set(h.datum+":"+h.baustelle_id,{date:h.datum,siteId:h.baustelle_id});
 for(const p of ownProd)if(p.baustelle_id!=null)expected.set(p.datum+":"+p.baustelle_id,{date:p.datum,siteId:p.baustelle_id});
 const alerts:{kind:"hours"|"productivity",date:string,siteId:number|null,site:string}[]=[];
 const employment=await db.from("workers").select("created_at").eq("id",Number(user.id)).single();
 if(employment.error)return NextResponse.json({error:"Unavailable"},{status:503,headers});
 const hired=String(employment.data?.created_at??"").slice(0,10);
 for(let d=start;d<today;d=new Date(Date.parse(d+"T12:00:00Z")+86400000).toISOString().slice(0,10)){
  const weekday=new Date(d+"T12:00:00Z").getUTCDay();
  if(d<hired||weekday===0||weekday===6||(holidays.data??[]).some(h=>h.holiday_date===d))continue;
  if(!ownHours.some(h=>h.datum===d)&&![...expected.values()].some(p=>p.date===d))alerts.push({kind:"hours",date:d,siteId:null,site:""});
 }
 const ids=[...new Set([...expected.values()].map(p=>p.siteId))];
 const sites=ids.length?await db.from("baustellen").select("id,naziv").in("id",ids):{data:[],error:null};
 if(sites.error)return NextResponse.json({error:"Unavailable"},{status:503,headers});
 const siteNames=new Map((sites.data??[]).map(s=>[s.id,s.naziv]));
 for(const p of expected.values()){
 const dayHours=ownHours.filter(h=>h.datum===p.date);
 const worked=dayHours.some(h=>norm(h.tip_unosa||"RAD")==="rad")||ownProd.some(h=>h.datum===p.date);
 if(!worked&&((holidays.data??[]).some(h=>h.holiday_date===p.date)||dayHours.some(h=>["praznik","bolovanje","godisnji","godišnji"].includes(norm(h.tip_unosa)))))continue;
 const site=siteNames.get(p.siteId)||"Baustelle";
 if(!dayHours.some(h=>h.baustelle_id===p.siteId&&norm(h.tip_unosa||"RAD")==="rad"))alerts.push({...p,site,kind:"hours"});
 if(!ownProd.some(h=>h.datum===p.date&&h.baustelle_id===p.siteId))alerts.push({...p,site,kind:"productivity"});
 }
 return NextResponse.json({userId:user.id,alerts:alerts.sort((a,b)=>b.date.localeCompare(a.date))},{headers});
}
