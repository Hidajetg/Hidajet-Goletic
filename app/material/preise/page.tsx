import Link from "next/link";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {getVerifiedAdmin} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import type {CSSProperties} from "react";

export const dynamic="force-dynamic";
type Row=Record<string,any>;
const norm=(s:unknown)=>String(s??"").trim().toLowerCase();
const unit=(s:unknown)=>{const a=norm(s);return ({"kom":"stk.","stk":"stk.","stück":"stk.","stük":"stk.","vreća":"sack","vreca":"sack","säcke":"sack","rola":"rolle","m2":"m²","m3":"m³","lfm":"m"} as Record<string,string>)[a]||a;};
function finite(x:unknown){if(x===null||x===undefined||String(x).trim()==="")return null;const n=Number(x);return Number.isFinite(n)&&n>=0&&n<=1e9?n:null;}
function yearOf(x:unknown){const y=Number(x);return Number.isInteger(y)&&y>=2000&&y<=2100?y:new Date().getFullYear();}
const euro=(x:unknown)=>{const n=finite(x);return n===null?"—":n.toLocaleString("de-AT",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";};
const field:CSSProperties={background:"#080808",color:"#fff",border:"1px solid #555",borderRadius:6,padding:8,maxWidth:"100%"};
const btn:CSSProperties={background:"#0f766e",color:"#fff",padding:"9px 14px",borderRadius:6,border:0,cursor:"pointer",textDecoration:"none",display:"inline-block"};
const td:CSSProperties={padding:8,borderBottom:"1px solid #333",verticalAlign:"top"};
const groups:Record<string,string>={"Priprema podloge":"Untergrundvorbereitung","Hidroizolacija":"Abdichtung","Ljepilo":"Kleber","Fuge":"Fugen","Silikoni":"Silikone","Terase":"Terrassen","Dodaci":"Zubehör","Keramika":"Fliesen"};
async function save(f:FormData){
 "use server";
 const admin=await getVerifiedAdmin();if(!admin)throw new Error("Forbidden");
 const year=yearOf(f.get("year")),id=String(f.get("material")??""),u=String(f.get("unit")??"").trim().slice(0,40);
 if(!/^\d+$/.test(id)||!u)throw new Error("Ungültiger Artikel.");
 const {data:m,error}=await db.from("materials").select("id,naziv,jedinica").eq("id",Number(id)).maybeSingle();
 if(error||!m)throw new Error("Artikel nicht gefunden.");
 const prev=await db.from("economy_records").select("kind,data").eq("year",year).in("kind",["price","sellprice"]).filter("data->>material","eq",id).order("id",{ascending:false}).limit(1000);
 if(prev.error)throw new Error("Preise konnten nicht geprüft werden.");
 const rows:Row[]=[];
 for(const kind of ["price","sellprice"]){
  const raw=String(f.get(kind)??"").trim();if(!raw)continue;
  const price=finite(raw);if(price===null)throw new Error("Ungültiger Preis.");
  const old=(prev.data||[]).find((r:Row)=>r.kind===kind&&!r.data.entry&&unit(r.data.unit)===unit(u));
  if(old&&finite(old.data.price)===price)continue;
  const supplier=String(f.get("supplier")??"").trim().slice(0,150)||old?.data?.supplier||"";
  const source=String(f.get(kind==="price"?"buySource":"sellSource")??"").trim().slice(0,250);
  rows.push({year,kind,created_by:Number(admin.id),data:{material:id,name:m.naziv,unit:u,price,supplier,source:source||"Manuelle Eingabe",estimated:kind==="sellprice"||f.get("estimated")==="on",entry:"",site:""}});
 }
 if(rows.length){const {error:e}=await db.from("economy_records").insert(rows);if(e)throw new Error("Speichern fehlgeschlagen.");}
 revalidatePath("/material/preise");revalidatePath("/ekonomija");
}
async function saveMarkup(f:FormData){
 "use server";
 const admin=await getVerifiedAdmin();if(!admin)throw new Error("Forbidden");
 const year=yearOf(f.get("year")),markup=finite(f.get("markup"));if(markup===null||markup>1000)throw new Error("Ungültiger Aufschlag.");
 const {error}=await db.from("economy_records").insert({year,kind:"sellprice",data:{policy:"markup",markup,estimated:true},created_by:Number(admin.id)});if(error)throw new Error("Speichern fehlgeschlagen.");
 revalidatePath("/material/preise");revalidatePath("/ekonomija");
}
export default async function MaterialPrices({searchParams}:{searchParams:Promise<{year?:string;q?:string;group?:string;status?:string}>}){
 if(!await getVerifiedAdmin())redirect("/dashboard");
 const params=await searchParams,year=yearOf(params.year),q=norm(params.q),group=String(params.group||""),status=params.status==="all"||params.status==="missing"?params.status:"priced";
 const [mm,gg,rr]=await Promise.all([
  db.from("materials").select("id,naziv,jedinica,group_id,active").order("naziv").limit(1000),
  db.from("material_groups").select("id,naziv,sort_order").order("sort_order").limit(1000),
  db.from("economy_records").select("id,kind,data").eq("year",year).in("kind",["price","sellprice"]).order("id",{ascending:false}).limit(1000)
 ]);
 const rows:Row[]=rr.data||[],catalog:Row[]=(mm.data||[]).filter((m:Row)=>m.active!==false),groupList:Row[]=gg.data||[];
 const lookup=new Map<string,Row>();for(const r of rows){const d=r.data;if(!d.material||d.entry)continue;const key=r.kind+"|"+d.material+"|"+unit(d.unit);if(!lookup.has(key))lookup.set(key,d);}
 const get=(kind:string,id:unknown,u:unknown)=>lookup.get(kind+"|"+id+"|"+unit(u));
 const priced=catalog.filter(m=>get("price",m.id,m.jedinica)).length;
 const pricedIds=new Set([...lookup.entries()].filter(([k,v])=>k.startsWith("price|")&&finite(v.price)!==null).map(([,v])=>String(v.material)));
 const pricedArticles=catalog.filter(m=>pricedIds.has(String(m.id))).length;
 const markup=finite(rows.find(r=>r.kind==="sellprice"&&r.data.policy==="markup")?.data.markup)??30;
 const filtered=catalog.filter(m=>(!group||String(m.group_id)===group)&&(!q||norm(m.naziv).includes(q)||rows.some(r=>String(r.data.material)===String(m.id)&&norm(r.data.supplier).includes(q)))&&(status==="all"||(status==="priced"&&pricedIds.has(String(m.id)))||(status==="missing"&&!get("price",m.id,m.jedinica)))).sort((a,b)=>Number(pricedIds.has(String(b.id)))-Number(pricedIds.has(String(a.id)))||String(a.naziv).localeCompare(String(b.naziv),"de"));
 return <main style={{background:"#000",color:"#fff",minHeight:"100dvh",padding:16,maxWidth:1400,margin:"auto"}}>
 <Link href="/material" style={{color:"#60a5fa"}}>← Material</Link><h1 style={{color:"#ff7900",fontSize:26}}>Materialpreise – Einkauf &amp; Verkauf</h1>
 <p style={{color:"#aaa"}}>Netto je Erfassungseinheit. Einkaufspreise aus Belegen haben Vorrang. Verkaufspreise in dieser Liste sind Richtwerte, keine bestätigten Baustellenumsätze. Angebot und Rechnung werden in Wirtschaft → Baustellen getrennt berücksichtigt.</p>
 <div style={{display:"flex",gap:12,flexWrap:"wrap",marginBottom:12}}><span>{catalog.length} Artikel</span><span style={{color:"#4ade80"}}>{pricedArticles} mit Einkaufspreis</span><span style={{color:"#fbbf24"}}>{catalog.length-pricedArticles} ohne Einkaufspreis · {catalog.length-priced} ohne Preis in Katalogeinheit</span><Link href={"/ekonomija?year="+year+"&tab=sites"} style={btn}>Baustellenkalkulation</Link></div>
 <form action={saveMarkup} style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap",marginBottom:14}}><input type="hidden" name="year" value={year}/><label>Vorläufiger Verkaufsaufschlag: <input name="markup" type="number" min={0} max={1000} step="0.1" required defaultValue={markup} style={{...field,width:75}}/> %</label><button style={btn}>Aufschlag speichern</button><small style={{color:"#fbbf24"}}>Nur Schätzung, wenn kein individueller VK vorliegt. Standard vorläufig 30 % auf EK.</small></form>
 <form method="get" action="/material/preise" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
 <input name="year" type="number" min={2000} max={2100} defaultValue={year} aria-label="Jahr" style={{...field,width:90}}/>
 <input name="q" defaultValue={params.q||""} placeholder="Artikel oder Lieferant suchen" style={field}/>
 <select name="group" defaultValue={group} aria-label="Materialgruppe" style={field}><option value="">Alle Gruppen</option>{groupList.map(g=><option key={g.id} value={g.id}>{groups[g.naziv]||g.naziv}</option>)}</select><select name="status" defaultValue={status} aria-label="Preisstatus" style={field}><option value="priced">Mit Einkaufspreis</option><option value="all">Alle Artikel</option><option value="missing">Fehlender Preis / Katalogeinheit</option></select><button style={btn}>Anzeigen</button></form>
 {(mm.error||gg.error||rr.error||rows.length===1000)&&<p style={{color:"#fbbf24"}}>Daten konnten nicht vollständig geladen werden.</p>}
 <div style={{overflowX:"auto"}}><table style={{borderCollapse:"collapse",width:"100%",fontSize:13,textAlign:"left"}}><thead><tr>{["Material / Gruppe","Einheit","Einkauf netto","Verkauf netto (Richtwert)","Differenz / Einheit","Quelle / Status","Bearbeiten"].map(h=><th key={h} style={td}>{h}</th>)}</tr></thead><tbody>
 {filtered.flatMap(m=>{const units=new Map<string,string>([[unit(m.jedinica),m.jedinica]]);for(const r of rows){if(String(r.data.material)===String(m.id)&&!r.data.entry&&r.data.unit&&!units.has(unit(r.data.unit)))units.set(unit(r.data.unit),r.data.unit);}return [...units.values()].filter(u=>status!=="priced"||get("price",m.id,u)).sort((a,b)=>Number(!!get("price",m.id,b))-Number(!!get("price",m.id,a))).map(u=>{
 const buy=get("price",m.id,u),sell=get("sellprice",m.id,u),b=finite(buy?.price),manualSale=finite(sell?.price),s=manualSale??(b===null?null:Math.round(b*(1+markup/100)*1e6)/1e6),g=groupList.find(g=>String(g.id)===String(m.group_id));
 return <tr key={m.id+"|"+unit(u)}><td style={td}><strong>{m.naziv}</strong><div style={{color:"#aaa"}}>{groups[g?.naziv]||g?.naziv||"—"}</div></td><td style={td}>{unit(u)==="stk."?"Stk.":unit(u)==="sack"?"Sack":unit(u)==="m²"?"m²":u}{unit(u)!==unit(m.jedinica)&&<div style={{color:"#fbbf24"}}>Andere Einheit</div>}</td><td style={td}>{euro(b)}</td><td style={td}>{euro(s)}{s!==null&&<div style={{fontSize:11,color:"#fbbf24"}}>{manualSale!==null?"Manueller Richtwert":"EK + "+markup+" % (Schätzung)"}</div>}</td><td style={td}>{b!==null&&s!==null?(s>=b?euro(s-b):<span style={{color:"#f87171"}}>-{euro(b-s)}</span>):"—"}</td><td style={td}><div>{buy?.supplier||"—"}</div><div style={{color:"#aaa",maxWidth:220,overflowWrap:"anywhere"}}>{buy?.source?.startsWith("Nocker & Bernardi – bereitgestellte Netto-Rechnungsübersicht")?<span title={buy.source}>Interne Rechnungsübersicht</span>:buy?.source?.startsWith("https://")?<a href={buy.source} target="_blank" rel="noreferrer" style={{color:"#60a5fa"}}>Preisliste</a>:buy?.source||"Kein Einkaufspreis"}</div><small style={{color:buy&&!buy.estimated?"#4ade80":"#fbbf24"}}>{buy?buy.estimated?"Geschätzt":"Erfasst":"Offen"}</small>{sell&&<div style={{color:"#aaa"}}>VK: {sell.source||"Schätzung"}</div>}</td><td style={td}><details><summary style={{cursor:"pointer",color:"#60a5fa"}}>Preise ändern</summary><form action={save} style={{display:"grid",gap:6,minWidth:160,marginTop:6}}><input type="hidden" name="year" value={year}/><input type="hidden" name="material" value={m.id}/><input type="hidden" name="unit" value={u}/><label>Einkauf netto<input name="price" type="number" min="0" step="0.000001" defaultValue={b??""} style={{...field,width:"100%"}}/></label><label>Verkaufsrichtwert netto<input name="sellprice" type="number" min="0" step="0.000001" defaultValue={manualSale??""} style={{...field,width:"100%"}}/></label><label>Lieferant<input name="supplier" defaultValue={buy?.supplier||""} style={{...field,width:"100%"}}/></label><label>Einkaufsquelle<input name="buySource" placeholder="Rechnung / Preisliste" style={{...field,width:"100%"}}/></label><label>Verkaufsquelle<input name="sellSource" placeholder="Angebot / Schätzung" style={{...field,width:"100%"}}/></label><label><input name="estimated" type="checkbox" defaultChecked={buy?.estimated!==false}/> Einkauf geschätzt</label><button style={btn}>Speichern</button></form></details></td></tr>;});})}
 </tbody></table></div>{!filtered.length&&<p>Keine Artikel für diesen Filter. <Link href={"/material/preise?year="+year+"&status=all"} style={{color:"#60a5fa"}}>Alle Artikel anzeigen</Link></p>}
 <p style={{fontSize:12,color:"#aaa"}}>Ein leeres Feld bleibt offen. Liter und Kilogramm werden nicht ohne bestätigte Umrechnung gleichgesetzt. Richtwerte werden nicht als Rechnungsumsatz ausgewiesen.</p></main>;
}
