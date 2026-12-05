import Link from "next/link";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {getVerifiedAdmin} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import {splitMonthlyCents,viennaMonth} from "../../lib/fuel-allocation";
import {fuelLabels} from "../../lib/vehicle-fuel-labels";
import EconomyAI from "../EconomyAI";
import RouteEstimate from "./RouteEstimate";
import type {CSSProperties,ReactNode} from "react";
export const dynamic="force-dynamic";
export const maxDuration=60;
type Row=Record<string,any>;
const panel:CSSProperties={background:"#141414",border:"1px solid #333",borderRadius:10,padding:14,marginBottom:14};
const field:CSSProperties={background:"#080808",color:"#fff",border:"1px solid #555",borderRadius:6,padding:9,minWidth:0,maxWidth:"100%"};
const btn:CSSProperties={background:"#0f766e",color:"#fff",border:0,borderRadius:6,padding:"10px 16px",cursor:"pointer"};
const form:CSSProperties={display:"flex",gap:8,flexWrap:"wrap",alignItems:"end",marginBottom:12};
const eur=(n:number)=>n.toLocaleString("de-AT",{style:"currency",currency:"EUR"});
const num=(n:number)=>n.toLocaleString("de-AT",{maximumFractionDigits:2});
const norm=(s:unknown)=>String(s||"").trim().replace(/\s+/g," ").toLocaleLowerCase("de-AT");
const day=(v:string)=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(v));
function monthOf(v:unknown){const s=String(v||"");return /^(20\d\d)-(0[1-9]|1[0-2])$/.test(s)?s:viennaMonth(new Date().toISOString());}
function monthEnd(m:string){const d=new Date(m+"-01T12:00:00Z");d.setUTCMonth(d.getUTCMonth()+1);return d.toISOString().slice(0,10);}
function positiveId(v:unknown){const s=String(v||"");if(!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)<=0)throw Error("Ungültige ID.");return s;}
function amount(v:unknown,max:number){const s=String(v??"").trim();if(!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(s))throw Error("Ungültige Kilometerangabe.");const n=Number(s.replace(",","."));if(n>max)throw Error("Kilometerangabe zu groß.");return n;}
async function routeEstimate(_previous:string,f:FormData){
 "use server";if(!await getVerifiedAdmin())return "Zugriff verweigert.";
 const key=process.env.GOOGLE_MAPS_ROUTES_API_KEY;if(!key)return "Google Maps Routes API ist nicht eingerichtet.";
 const origin=String(f.get("origin")||"").trim().slice(0,300),destination=String(f.get("destination")||"").trim().slice(0,300);
 if(!origin||!destination)return "Beide Adressen eingeben.";
 async function distance(from:string,to:string){
  const res=await fetch("https://routes.googleapis.com/directions/v2:computeRoutes",{method:"POST",headers:{"Content-Type":"application/json","X-Goog-Api-Key":key!,"X-Goog-FieldMask":"routes.distanceMeters"},body:JSON.stringify({origin:{address:from},destination:{address:to},travelMode:"DRIVE",routingPreference:"TRAFFIC_UNAWARE",computeAlternativeRoutes:false}),signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error();const j=await res.json(),m=j.routes?.[0]?.distanceMeters;if(typeof m!=="number"||!Number.isFinite(m)||m<0)throw Error();return m/1000;
 }
 try{const [out,back]=await Promise.all([distance(origin,destination),distance(destination,origin)]);return "Hinfahrt: "+num(out)+" km · Rückfahrt: "+num(back)+" km · Gesamt: "+num(Math.round((out+back)*100)/100)+" km. Bitte prüfen und in der Streckentabelle speichern.";}catch{return "Route konnte nicht berechnet werden. Adressen und API-Konfiguration prüfen.";}
}
async function saveDistance(f:FormData){
 "use server";const admin=await getVerifiedAdmin();if(!admin)throw Error("Zugriff verweigert.");
 const site=positiveId(f.get("site")),km=amount(f.get("km"),2000);
 const check=await db.from("baustellen").select("id").eq("id",Number(site)).maybeSingle();if(check.error||!check.data)throw Error("Baustelle fehlt.");
 const {error}=await db.from("vehicle_site_distances").upsert({site_id:Number(site),roundtrip_km:km,updated_by:Number(admin.id),updated_at:new Date().toISOString()});if(error)throw Error("Speichern fehlgeschlagen.");
 revalidatePath("/ekonomija/gorivo");
}
async function saveAllocation(f:FormData){
 "use server";const admin=await getVerifiedAdmin();if(!admin)throw Error("Zugriff verweigert.");
 const car=positiveId(f.get("car")),month=monthOf(f.get("month")),total=amount(f.get("total"),100000);
 if(total<=0||f.get("confirm")!=="on")throw Error("Gesamtkilometer und Bestätigung fehlen.");
 const siteKm:Record<string,number>={};for(const [key,value] of f.entries()){if(!key.startsWith("km:")||!String(value).trim())continue;const id=positiveId(key.slice(3)),km=amount(value,100000);if(km>0)siteKm[id]=km;}
 if(Object.keys(siteKm).length>1000||!splitMonthlyCents(10000,total,siteKm))throw Error("Baustellenkilometer übersteigen die Gesamtkilometer.");
 const check=await db.from("cars").select("id").eq("id",Number(car)).maybeSingle();if(check.error||!check.data)throw Error("Fahrzeug fehlt.");
 const ids=Object.keys(siteKm).map(Number);if(ids.length){const res=await db.from("baustellen").select("id").in("id",ids);if(res.error||res.data?.length!==ids.length)throw Error("Baustelle fehlt.");}
 const {error}=await db.from("vehicle_month_allocations").upsert({car_id:Number(car),month:month+"-01",total_km:total,site_km:siteKm,updated_by:Number(admin.id),updated_at:new Date().toISOString()});if(error)throw Error("Speichern fehlgeschlagen.");
 revalidatePath("/ekonomija");revalidatePath("/ekonomija/gorivo");
}
async function resetAllocation(f:FormData){
 "use server";if(!await getVerifiedAdmin())throw Error("Zugriff verweigert.");
 const car=positiveId(f.get("car")),month=monthOf(f.get("month"));
 const {error}=await db.from("vehicle_month_allocations").delete().eq("car_id",Number(car)).eq("month",month+"-01");if(error)throw Error("Löschen fehlgeschlagen.");
 revalidatePath("/ekonomija");revalidatePath("/ekonomija/gorivo");
}
function Table({heads,children}:{heads:string[],children:ReactNode}){return <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13,textAlign:"left"}}><thead><tr>{heads.map(h=><th key={h} style={{padding:8,borderBottom:"1px solid #444"}}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;}
function C({children}:{children:ReactNode}){return <td style={{padding:8,borderBottom:"1px solid #292929"}}>{children}</td>;}
async function paged(query:(lo:number,hi:number)=>PromiseLike<{data:Row[]|null;error:unknown}>){const rows:Row[]=[];for(let lo=0;lo<30000;lo+=1000){const r=await query(lo,lo+999);if(r.error)return {rows,error:true};rows.push(...(r.data||[]));if((r.data||[]).length<1000)return {rows,error:false};}return {rows,error:true};}
export default async function FuelOverview({searchParams}:{searchParams:Promise<{month?:string;car?:string;worker?:string}>}){
 if(!await getVerifiedAdmin())redirect("/dashboard");
 const params=await searchParams,month=monthOf(params.month),start=month+"-01",end=monthEnd(month),today=day(new Date().toISOString());
 const car=/^\d+$/.test(params.car||"")?String(params.car):"",worker=String(params.worker||"").slice(0,150);
 // Broad UTC window, then filter in Vienna time to cover both DST offsets.
 const lo=new Date(Date.parse(start+"T00:00:00Z")-86400000).toISOString(),hi=new Date(Date.parse(end+"T00:00:00Z")+86400000).toISOString();
 const [f,c,s,d,a,h,k,w]=await Promise.all([
 paged((x,y)=>db.from("vehicle_fuel_entries").select("id,car_id,car_name,plate,worker_name,fuel,quantity,unit,amount,created_at,odometer_km,full_tank").gte("created_at",lo).lt("created_at",hi).order("created_at").order("id").range(x,y)),
 db.from("cars").select("id,name,plate").order("name").limit(1000),
 db.from("baustellen").select("id,naziv,lokacija").order("naziv").limit(1000),
 db.from("vehicle_site_distances").select("site_id,roundtrip_km").limit(1000),
 db.from("vehicle_month_allocations").select("car_id,total_km,site_km").eq("month",start).limit(1000),
 paged((x,y)=>db.from("car_assignments").select("id,car_id,worker_name,check_in_at,check_out_at,is_active").lt("check_in_at",hi).or("check_out_at.is.null,check_out_at.gte."+lo).order("id").range(x,y)),
 paged((x,y)=>db.from("work_calendar").select("id,datum,worker_name,baustelle_id").gte("datum",start).lt("datum",end).order("id").range(x,y)),
 paged((x,y)=>db.from("baustelle_hours").select("id,datum,radnik,baustelle_id,tip_unosa,sati,ukupno_sati").gte("datum",start).lt("datum",end).order("id").range(x,y))
 ]);
 const failed=!!(f.error||c.error||s.error||d.error||a.error||h.error||k.error||w.error||[c.data?.length,s.data?.length,d.data?.length,a.data?.length].includes(1000));
 const fuel=f.rows.filter(r=>viennaMonth(r.created_at)===month),cars:Row[]=c.data||[],sites:Row[]=s.data||[],distances=new Map((d.data||[]).map(r=>[String(r.site_id),Number(r.roundtrip_km)])),allocs:Row[]=a.data||[];
 const selected=cars.find(r=>String(r.id)===car),saved=allocs.find(r=>String(r.car_id)===car);
 const currentFuel=fuel.filter(r=>String(r.car_id)===car);
 const paidCents=currentFuel.reduce((n,r)=>n+Math.round(Number(r.amount)*100),0);
 const proposals=new Map<string,number>();let ambiguous=0,plannedOnly=0,unmatched=0;
 if(selected&&!failed){
 for(let date=start;date<end&&date<=today;date=new Date(Date.parse(date+"T12:00:00Z")+86400000).toISOString().slice(0,10)){
  const names=[...new Set(h.rows.filter(r=>String(r.car_id)===car&&r.check_in_at&&day(r.check_in_at)<=date&&((r.check_out_at&&day(r.check_out_at)>=date)||(!r.check_out_at&&r.is_active))).map(r=>norm(r.worker_name)))];
  if(names.length!==1){if(names.length>1)ambiguous++;continue;}const driver=names[0];
  const actual=[...new Set(w.rows.filter(r=>r.datum===date&&norm(r.radnik)===driver&&(!norm(r.tip_unosa)||norm(r.tip_unosa)==="rad")&&Number(r.ukupno_sati??r.sati)>0&&r.baustelle_id).map(r=>String(r.baustelle_id)))];
  const planned=[...new Set(k.rows.filter(r=>r.datum===date&&norm(r.worker_name)===driver&&r.baustelle_id).map(r=>String(r.baustelle_id)))];
  const ids=actual.length?actual:planned;
  if(ids.length===1){const id=ids[0];proposals.set(id,(proposals.get(id)||0)+1);if(!actual.length)plannedOnly++;}
  else if(ids.length>1)ambiguous++;else unmatched++;
 }}
 const savedKm:Record<string,number>=saved?.site_km||{};
 const split=saved?splitMonthlyCents(paidCents,Number(saved.total_km),savedKm):null;
 const knownKm=[...proposals].reduce((n,[id,days])=>n+days*(distances.get(id)??0),0);
 const missingDistances=[...proposals].filter(([id])=>!distances.has(id)).length;
 const ordered=[...sites].sort((a,b)=>Number(proposals.has(String(b.id))||String(b.id) in savedKm)-Number(proposals.has(String(a.id))||String(a.id) in savedKm));
 const visible=fuel.filter(r=>(!car||String(r.car_id)===car)&&(!worker||r.worker_name===worker));
 const readings=currentFuel.filter(r=>r.odometer_km!==null&&r.odometer_km!==undefined).map(r=>Number(r.odometer_km));
 const observed=readings.length>=2&&readings.every((n,i)=>i===0||n>=readings[i-1])?readings[readings.length-1]-readings[0]:null;
 const fullIndices=currentFuel.map((r,i)=>r.full_tank&&r.odometer_km!=null?i:-1).filter(i=>i>=0);
 const interval=fullIndices.length>=2?currentFuel.slice(fullIndices[0],fullIndices[fullIndices.length-1]+1):[];
 const distance=interval.length>1?Number(interval[interval.length-1].odometer_km)-Number(interval[0].odometer_km):0;
 const measured=interval.length>1&&distance>0&&interval.every((r,i)=>r.fuel===interval[0].fuel&&r.odometer_km!=null&&(i===0||Number(r.odometer_km)>=Number(interval[i-1].odometer_km)))?{value:interval.slice(1).reduce((n,r)=>n+Number(r.quantity),0)/distance*100,unit:String(interval[0].unit),distance}:null;
 const aiData={month,carSelected:!!selected,paid:paidCents/100,proposedRoundtripKm:knownKm,plannedOnlyDays:plannedOnly,ambiguousDays:ambiguous,daysWithoutSite:unmatched,missingDistances,observedOdometerDifference:observed,measuredConsumption:measured,confirmedTotalKm:saved?.total_km??null,allocated:split?(paidCents-(split.unassigned||0))/100:null,unassigned:split?(split.unassigned||0)/100:null,dataIncomplete:failed};
 async function askAI(_previous:string,f:FormData){
 "use server";if(!await getVerifiedAdmin())return "Zugriff verweigert.";const key=process.env.OPENAI_API_KEY;if(!key)return "OpenAI API fehlt.";
 const question=String(f.get("question")||"").trim().slice(0,1000);if(!question)return "Bitte Frage eingeben.";
 try{const res=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||process.env.OPENAI_INVOICE_MODEL||"gpt-5.5",store:false,max_output_tokens:1000,instructions:"Antworte auf Deutsch. Prüfe nur die übermittelten Summen und Datenlücken der Fahrzeugkosten. Plane keine unbekannten Routen, erfinde keine Kilometer oder Preise. Tankzahlungen sind nicht identisch mit tatsächlichem Verbrauch. Nur Vorschläge, keine Datenänderung.",input:JSON.stringify({question,data:aiData})}),signal:AbortSignal.timeout(40000)});if(!res.ok)return "KI-Anfrage fehlgeschlagen ("+res.status+").";const j=await res.json();return (j.output||[]).flatMap((o:Row)=>o.content||[]).filter((x:Row)=>x.type==="output_text").map((x:Row)=>x.text).join("\n")||"Keine Antwort.";}catch{return "KI derzeit nicht verfügbar.";}
 }
 return <main style={{background:"#000",color:"#fff",minHeight:"100dvh",maxWidth:1400,margin:"auto",padding:16}}>
 <Link href="/auta" style={{color:"#60a5fa"}}>← Fahrzeuge</Link> · <Link href="/ekonomija?tab=fixed&section=cars" style={{color:"#60a5fa"}}>Wirtschaft</Link>
 <h1 style={{color:"#ff7900",fontSize:26}}>Tankübersicht / Fahrzeugkosten</h1>
 <form style={form}><label>Monat <input name="month" type="month" defaultValue={month} style={field}/></label><label>Fahrzeug <select name="car" defaultValue={car} style={field}><option value="">Alle Fahrzeuge</option>{cars.map(r=><option key={r.id} value={r.id}>{r.name} {r.plate}</option>)}</select></label><label>Mitarbeiter (Tankliste) <select name="worker" defaultValue={worker} style={field}><option value="">Alle</option>{[...new Set(fuel.map(r=>String(r.worker_name)))].sort().map(n=><option key={n}>{n}</option>)}</select></label><button style={btn}>Anzeigen</button></form>
 {failed&&<p style={{color:"#fbbf24"}}>Daten unvollständig. Keine neue Kostenverteilung möglich.</p>}
 <section style={panel}><h2>Monatliche Tank- und Ladezahlungen</h2><p>Gesamt alle Fahrzeuge: {eur(fuel.reduce((n,r)=>n+Number(r.amount),0))} · Auswahl: {eur(visible.reduce((n,r)=>n+Number(r.amount),0))}</p>
 <Table heads={["Datum","Mitarbeiter","Fahrzeug","Kraftstoff","Menge","Bezahlt","Kilometerstand","Voll"]}>{[...visible].reverse().map(r=><tr key={r.id}><C>{new Date(r.created_at).toLocaleString("de-AT",{timeZone:"Europe/Vienna"})}</C><C>{r.worker_name}</C><C>{r.car_name} {r.plate}</C><C>{fuelLabels.de[r.fuel as keyof typeof fuelLabels.de]||r.fuel}</C><C>{num(Number(r.quantity))} {r.unit}</C><C>{eur(Number(r.amount))}</C><C>{r.odometer_km==null?"—":num(Number(r.odometer_km))+" km"}</C><C>{r.full_tank==null?"—":r.full_tank?"Ja":"Nein"}</C></tr>)}</Table>
 {!visible.length&&<p>Keine Einträge.</p>}</section>
 <section style={panel}><h2>Baustellenbezogene Kraftstoffkosten</h2><p style={{color:"#aaa"}}>Monatliche Zahlungen werden nach bestätigten Kilometern aufgeteilt. Die Differenz bleibt bei den Gemeinkosten. Das ist eine Kostenverteilung, keine Messung des tatsächlich verbrauchten Tankinhalts.</p>
 {!selected?<p>Bitte ein Fahrzeug auswählen.</p>:<>
 <p>{selected.name} {selected.plate} · Tankzahlungen: {eur(paidCents/100)}</p><p>Vorschlag: {num(knownKm)} km · {missingDistances} fehlende Entfernungen · {ambiguous} mehrdeutige Tage · {plannedOnly} Tage nur aus Planung · {unmatched} ohne Baustelle.</p><p>Aus erfassten Tachoständen innerhalb des Monats: {observed===null?"—":num(observed)+" km (nur zwischen erster und letzter Erfassung)"}.</p>
 {measured&&<p>Gemessener Verbrauch zwischen zwei Volltankungen: {num(measured.value)} {measured.unit}/100 km über {num(measured.distance)} km.</p>}
 <details style={{margin:"12px 0"}} open={missingDistances>0}><summary>Strecken hinterlegen – Hin- und Rückfahrt ab Firmenstandort</summary><p style={{color:"#aaa"}}>{process.env.GOOGLE_MAPS_ROUTES_API_KEY?"Die tatsächliche Straßenentfernung prüfen und hier speichern.":"Google Maps API ist nicht eingerichtet. Die tatsächliche Straßenentfernung bitte in Maps prüfen und hier eintragen."} Keine Luftlinien oder erfundenen Entfernungen.</p>{process.env.GOOGLE_MAPS_ROUTES_API_KEY&&<RouteEstimate action={routeEstimate} origin={process.env.SOLSTONE_ROUTE_ORIGIN||""}/>}
 {ordered.map(s=>{const id=String(s.id);return <form key={id} action={saveDistance} style={form}><input type="hidden" name="site" value={id}/><span style={{minWidth:180}}>{s.naziv} {s.lokacija||""}</span><input name="km" aria-label="Hin- und Rückfahrt km" type="number" step="0.01" min="0" max="2000" defaultValue={distances.get(id)??""} required style={{...field,width:110}}/><button disabled={failed} style={btn}>km speichern</button>{s.lokacija&&!String(s.lokacija).startsWith("http")&&<a href={"https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent("Zirl, Tirol, Österreich")+"&destination="+encodeURIComponent(s.lokacija+", Österreich")+"&travelmode=driving"} target="_blank" rel="noreferrer" style={{color:"#60a5fa"}}>Route prüfen</a>}</form>;})}</details>
 <form action={saveAllocation}><input type="hidden" name="car" value={car}/><input type="hidden" name="month" value={month}/><label>Gesamtkilometer im Monat (tatsächlich, inkl. sonstiger Fahrten) <input name="total" type="number" min="0.01" max="100000" step="0.01" required defaultValue={saved?.total_km??""} style={field}/></label>
 <Table heads={["Baustelle","Erkannte Tage","Vorschlag km","Bestätigte km","Zugeordnet (gespeichert)"]}>{ordered.map(s=>{const id=String(s.id),days=proposals.get(id)||0,km=distances.get(id),suggest=days>0&&km!==undefined?Math.round(days*km*100)/100:null;return <tr key={id}><C>{s.naziv}</C><C>{days||"—"}</C><C>{suggest===null?"—":num(suggest)}</C><C><input name={"km:"+id} type="number" min="0" max="100000" step="0.01" defaultValue={saved?savedKm[id]??"":suggest??""} style={{...field,width:100}}/></C><C>{split?eur((split[id]||0)/100):"—"}</C></tr>;})}</Table>
 <p style={{color:"#aaa"}}>Mehrere Baustellen am selben Tag oder unklare Fahrzeugzuordnung bitte manuell prüfen; keine automatische Doppelzählung.</p><label><input name="confirm" type="checkbox" required/> Kilometer und Aufteilung geprüft</label> <button disabled={failed} style={btn}>Verteilung speichern</button></form>
 {split&&<p>Gespeichert: {eur((paidCents-(split.unassigned||0))/100)} Baustellen · {eur((split.unassigned||0)/100)} nicht zugeordnet.</p>}
 {saved&&<form action={resetAllocation}><input type="hidden" name="car" value={car}/><input type="hidden" name="month" value={month}/><button style={{...btn,background:"#702222"}}>Verteilung zurücksetzen</button></form>}
 </>}</section>
 <EconomyAI action={askAI}/>
 </main>;
}
