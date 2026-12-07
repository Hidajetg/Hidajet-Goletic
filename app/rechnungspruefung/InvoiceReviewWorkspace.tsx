"use client";

import Link from "next/link";
import {useEffect,useState,useRef, type ReactNode} from "react";
import {supabase} from "../lib/supabase";
import JSZip from "jszip";

type Site={id:number;naziv:string;lokacija:string|null;review_date:string;date_source:"archive"|"last_work"};
type Entry=Record<string,unknown>;
type Report={site:{id:number;name:string;location?:string;description?:string};rooms:Entry[];productivity:Entry[];hours:Entry[];room_material:Entry[];site_material:Entry[];regie:Entry[];notes:Entry[]};
type Item={offer_position?:string;invoice_position?:string;is_additional?:boolean;position?:string;description?:string;status?:string;offered?:string|number;actual?:string|number;unit?:string;invoice?:string;offer_price?:string;invoice_price?:string;difference?:string;reason?:string;evidence?:string[]};
type NetLine={position:string;description:string;basis:string;quantity:string;unit_net:string;fixed_net:string;evidence:string;expected_cents:number|null};
type Financial={version:number;offer_cents:number|null;invoice_cents:number|null;offer_material_cents?:number|null;invoice_material_cents?:number|null;offer_material_evidence?:string;invoice_material_evidence?:string;expected_cents:number|null;known_cents:number|null;difference_cents:number|null;unknown_count:number;coverage_complete:boolean;adjustments_complete:boolean;open_positions:number;offer_evidence:string;invoice_evidence:string;lines:NetLine[];adjustments:{description:string;expected_cents:number|null;evidence:string}[]};
type Revision={index:number;invoice_name:string|null;replaced_at:string;has_pdf:boolean};
type Result={comparison_version?:number;summary?:string;items?:Item[];financial?:Financial};
type ResultView="table"|"detail";
type Review={id:string;baustelle_id:number;status:"draft"|"pending"|"completed"|"approved";offer_name:string|null;invoice_name:string|null;result:Result|null;requested_at:string|null;approved_at:string|null;updated_at:string;processing_started_at:string|null;processing_error:string|null;invoice_revisions?:Revision[];ai_usage?:{model?:string;input_tokens?:number;output_tokens?:number;total_tokens?:number}|null};
type Detail={report:Report;review:Review|null;offerUrl:string|null;invoiceUrl:string|null};
const endpoint="/api/rechnungspruefung";
const statusText={draft:"Entwurf",pending:"Prüfung bereit",completed:"Zur Freigabe",approved:"Freigegeben"};
const categories:Record<string,{label:string;color:string}>={ok:{label:"✓ Stimmt überein",color:"#166534"},difference:{label:"⚠ Abweichung",color:"#92400e"},missing:{label:"✕ Nicht dokumentiert",color:"#b91c1c"},extra:{label:"+ Zusatzleistung",color:"#1d4ed8"},review:{label:"? Manuell prüfen",color:"#6b21a8"}};
const str=(v:unknown)=>v===null||v===undefined?"—":String(v);
const arr=(v:unknown):Entry[]=>Array.isArray(v)?v:[];
function saveBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function request(body?:Record<string,unknown>,site?:string){
  const res=await fetch(endpoint+(site?"?site="+encodeURIComponent(site):""),{cache:"no-store",credentials:"include",...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});
  const data=await res.json();if(!res.ok)throw new Error(data.error||"Aktion fehlgeschlagen.");return data;
}
function Paper({children}:{children:ReactNode}){return <div className="ir-paper">{children}</div>;}
function Table({headers,rows}:{headers:string[];rows:string[][]}){return <table><thead><tr>{headers.map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table>;}
function ReportPaper({report:r}:{report:Report}){
  const room=(id:unknown)=>str(r.rooms.find(x=>String(x.id)===String(id))?.name??id);
  const hours=r.hours.reduce((s,h)=>s+Number(h.ukupno_sati??h.sati??0),0);
  return <Paper><div className="ir-docbrand">SOLSTONE <span>ABSCHLUSSBERICHT</span></div><h2>{r.site.name}</h2><p>{r.site.location}</p>
    <div className="ir-stats"><span><b>{r.rooms.length}</b> Räume</span><span><b>{r.productivity.length}</b> Leistungen</span><span><b>{hours.toLocaleString("de-AT",{maximumFractionDigits:2})}</b> Std.</span></div>
    {r.site.description&&<p>{r.site.description}</p>}
    <h3>Produktivität / Aufmaß</h3>{r.productivity.length?<Table headers={["Datum / Raum","Leistung","Menge"]} rows={r.productivity.map(p=>[str(p.datum)+" · "+room(p.room_id),[p.pozicija,p.posao,p.opis_posla,p.napomena].filter(Boolean).map(str).join(" · ")||"—",str(p.kolicina)+" "+str(p.jedinica)])}/>:<p>Keine Einträge.</p>}
    <h3>Arbeitsstunden</h3>{r.hours.length?<Table headers={["Datum","Mitarbeiter","Std."]} rows={r.hours.map(h=>[str(h.datum),str(h.radnik),str(h.ukupno_sati??h.sati)])}/>:<p>Keine Einträge.</p>}
    <h3>Material</h3>{[...r.room_material,...r.site_material].length?<Table headers={["Raum","Material","Menge"]} rows={[...r.room_material,...r.site_material].map(m=>[m.room_id?room(m.room_id):"Baustelle",str(m.material_name),str(m.kolicina)+" "+str(m.unit)])}/>:<p>Keine Einträge.</p>}
    <h3>Regiearbeiten</h3>{r.regie.length?r.regie.map((g,i)=><div className="ir-docnote" key={i}><b>{str(g.datum)} · {str(g.bericht_nr)}</b><p>{str(g.ausgefuehrte_arbeiten)}</p>{arr(g.workers).map((w,j)=><p key={j}>{str(w.worker_name)} · {str(w.stunden)} Std.</p>)}</div>):<p>Keine Regieberichte.</p>}
    {r.notes.length>0&&<><h3>Notizen</h3>{r.notes.map((n,i)=><p key={i}>{room(n.room_id)}: {str(n.text)}</p>)}</>}
  </Paper>;
}
function CleanPdfPreview({url,label}:{url:string;label:string}){
 const frame=useRef<HTMLIFrameElement>(null);
 function send(){frame.current?.contentWindow?.postMessage({type:"solstone-invoice-pdf",url},window.location.origin);}
 useEffect(()=>{send();},[url]);
 return <div className="ir-paper ir-pdf"><iframe ref={frame} title={label} src="/invoice-pdf-viewer.html" onLoad={send} referrerPolicy="no-referrer"/></div>;
}
function FilePaper({url,name,label,disabled,onFile}:{url:string|null;name:string|null;label:string;disabled:boolean;onFile:(f:File)=>void}){
  const input=useRef<HTMLInputElement>(null);
  return <><input type="file" accept="application/pdf,.pdf" ref={input} hidden onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)onFile(f);}}/>
    <div className="ir-paneltools">{url&&<a href={url} target="_blank" rel="noreferrer">PDF öffnen ↗</a>}<button disabled={disabled} onClick={()=>input.current?.click()}>{name?"PDF ersetzen":"+ PDF hinzufügen"}</button></div>
    {url?<CleanPdfPreview url={url} label={label}/>:<Paper><div className="ir-empty"><div className="ir-fileicon">▤</div><b>{name||label}</b><span>{name?"PDF-Vorschau nicht verfügbar":label==="Rechnung"?"Optional – kann später ergänzt werden":"Angebot als PDF hinzufügen"}</span><button disabled={disabled} onClick={()=>input.current?.click()}>PDF auswählen</button></div></Paper>}
    {name&&<div className="ir-filename" title={name}>{name}</div>}</>;
}
function quantity(value:unknown,unit?:string){
  const v=str(value).trim();
  return unit&&/^-?\d+(?:[.,]\d+)?$/.test(v)?v+" "+unit:v||"—";
}
function ResultPaper({review,view}:{review:Review|null;view:ResultView}){
  const result=review?.result;
  const items=Array.isArray(result?.items)?result.items:[];
  if(!result)return <Paper><div className="ir-empty"><div className="ir-fileicon">☷</div><b>{review?.processing_started_at&&Date.now()-Date.parse(review.processing_started_at)<310000?"Prüfung läuft …":review?.processing_error?"Prüfung fehlgeschlagen":review?.status==="pending"?"Prüfung bereit":"Noch keine Prüfung"}</b><span>{review?.processing_error|| (review?.processing_started_at&&Date.now()-Date.parse(review.processing_started_at)<310000?"Dokumente werden analysiert. Das Ergebnis erscheint automatisch.":review?.status==="pending"?"Unterlagen gespeichert. Prüfung starten.":"Baustelle und Angebot auswählen, dann Prüfung starten.")}</span></div></Paper>;
  const current=result.comparison_version===2;
  const hasInvoice=!!review?.invoice_name;
  const additional=(i:Item)=>i.is_additional===true||i.status==="extra";
  const position=(i:Item)=>current?(i.offer_position&&i.offer_position!=="—"?i.offer_position:i.invoice_position&&i.invoice_position!=="—"?i.invoice_position:"Zusatz"):(i.position||"—");
  const differentNumber=(i:Item)=>current&&i.offer_position&&i.invoice_position&&i.offer_position!=="—"&&i.invoice_position!=="—"&&i.offer_position!==i.invoice_position;
  const status=(i:Item)=>{
    if(!current)return {label:"Altprüfung",symbol:"?",color:"#64748b",className:"legacy"};
    if(i.status==="ok")return {label:hasInvoice?"Rechnung stimmt":"Menge stimmt",symbol:"✓",color:"#166534",className:"ok"};
    if(i.status==="difference")return {label:hasInvoice?"Rechnung abweichend":"Angebot abweichend",symbol:"✕",color:hasInvoice?"#b91c1c":"#92400e",className:hasInvoice?"bad":"warn"};
    if(i.status==="extra")return {label:"Zusatzleistung",symbol:"+",color:"#1d4ed8",className:"extra"};
    return {label:i.status==="missing"?"Nachweis fehlt":"Manuell prüfen",symbol:"!",color:"#92400e",className:"warn"};
  };
  const ordered=[...items].sort((a,b)=>{if(additional(a)!==additional(b))return additional(a)?1:-1;return position(a).localeCompare(position(b),"de-AT",{numeric:true});});
  const discrepancies=ordered.filter(i=>i.status!=="ok"&&i.status!=="extra");
  const extras=ordered.filter(additional);
  return <Paper>
    <div className="ir-docbrand">SOLSTONE <span>PRÜFERGEBNIS</span></div>
    <h2>{view==="table"?"Positionsprüfung":"Ausführliche Prüfung"}</h2>
    {!current&&<p className="ir-legacy">Vorherige Prüfung (inkl. Preise). Für die neue Mengenbewertung bitte „Erneut prüfen“ verwenden. Die alten Bewertungen werden nicht als neue Rechnungsfreigabe interpretiert.</p>}
    {current&&!hasInvoice&&<p className="ir-legacy">Ohne Rechnung: Vergleich Angebot / Solstone.</p>}
    {view==="table"?<>
      <div className="ir-qty-scroll"><table className="ir-qty-table">
        <colgroup><col style={{width:"12%"}}/><col style={{width:hasInvoice?"30%":"36%"}}/><col style={{width:hasInvoice?"16%":"22%"}}/><col style={{width:hasInvoice?"18%":"22%"}}/>{hasInvoice&&<col style={{width:"17%"}}/>}<col style={{width:hasInvoice?"7%":"8%"}}/></colgroup>
        <thead><tr><th>Pos.</th><th>Leistung</th><th>Angebot</th><th>Solstone</th>{hasInvoice&&<th>Rechnung</th>}<th aria-label="Status">✓</th></tr></thead>
        <tbody>{ordered.map((item,n)=>{const c=status(item);return <tr key={n}>
          <td><b>{position(item)}</b>{differentNumber(item)&&<small className="ir-pos-link" title="Rechnungsposition">→ {item.invoice_position}</small>}</td>
          <td>{item.description}{additional(item)&&<small className="ir-extra-label">+ Zusatz</small>}</td>
          <td>{quantity(item.offered,current?undefined:item.unit)}</td><td>{quantity(item.actual,current?undefined:item.unit)}</td>
          {hasInvoice&&<td className={"ir-qty-"+c.className}>{quantity(item.invoice,current?undefined:item.unit)}</td>}
          <td className={"ir-qty-status ir-qty-"+c.className} title={c.label} aria-label={c.label}>{c.symbol}</td>
        </tr>;})}</tbody>
      </table></div>
      <h3 className="ir-issue-heading">{current?hasInvoice?"Abweichungen / offene Nachweise":"Abweichungen vom Angebot / offene Nachweise":"Frühere Feststellungen"}</h3>
      {discrepancies.length===0?<p className="ir-no-issues">{current?"Keine Abweichungen oder offenen Nachweise ausgewiesen.":"Keine früheren Abweichungen ausgewiesen."}</p>:discrepancies.map((i,n)=>{const c=status(i);return <article className="ir-issue" key={n} style={{borderLeftColor:c.color}}><b style={{color:c.color}}>{c.symbol} Pos. {position(i)} · {i.description}</b><div>{current?i.difference&&i.difference!=="—"?i.difference:i.reason:i.reason}</div></article>;})}
      <h3 className="ir-extra-heading">Zusatzleistungen</h3>
      {extras.length===0?<p>Keine Zusatzleistungen ausgewiesen.</p>:extras.map((i,n)=><article className="ir-issue" key={n} style={{borderLeftColor:"#1d4ed8"}}><b style={{color:"#1d4ed8"}}>+ {i.description}</b><div>Solstone: {quantity(i.actual,current?undefined:i.unit)}{hasInvoice&&" · Rechnung: "+quantity(i.invoice,current?undefined:i.unit)}</div>{current&&i.status!=="ok"&&<div>{i.difference}</div>}</article>)}
    </>:<>
      {result.summary&&<p>{result.summary}</p>}
      {ordered.map((i,n)=>{const c=status(i);return <article className="ir-result" key={n} style={{borderLeftColor:c.color}}><b style={{color:c.color}}>{c.symbol} {c.label}</b>{additional(i)&&<span className="ir-extra-label"> + Zusatzleistung</span>}<h3>Pos. {position(i)}{differentNumber(i)?" → "+i.invoice_position:""} · {i.description}</h3><div>Angebot: {quantity(i.offered,current?undefined:i.unit)} / Solstone: {quantity(i.actual,current?undefined:i.unit)}</div>{hasInvoice&&<div className={"ir-qty-"+c.className}>Rechnung: {quantity(i.invoice,current?undefined:i.unit)}</div>}{i.difference&&i.difference!=="—"&&<p><b>{i.difference}</b></p>}<p>{i.reason}</p>{Array.isArray(i.evidence)&&i.evidence.length>0&&<small>Belege: {i.evidence.map(str).join(" · ")}</small>}</article>;})}
    </>}
  </Paper>;
}
const money=(c:number|null|undefined)=>typeof c==="number"&&Number.isSafeInteger(c)?(c/100).toLocaleString("de-AT",{style:"currency",currency:"EUR"}):"—";
function NetComparison({review,busy,onCompare}:{review:Review;busy:boolean;onCompare:()=>void}){
 const f=review.status==="completed"||review.status==="approved"?review.result?.financial:undefined;
 const hasInvoice=!!review.invoice_name;
 const diff=f?.difference_cents;
 const unknown=!f||f.expected_cents===null||diff===null||diff===undefined;
 const state=unknown?"warn":diff!==0?"bad":f.open_positions>0?"warn":"ok";
 const label=busy?"Vergleich läuft …":!f?"Noch nicht berechnet":unknown?"Nicht vollständig belegbar":diff!<0?(hasInvoice?"Zu wenig verrechnet":"Angebot unter Soll"):diff!>0?(hasInvoice?"Zu viel verrechnet":"Angebot über Soll"):f.open_positions>0?"Betrag stimmt – Positionen prüfen":hasInvoice?"✓ Rechnung stimmt":"✓ Angebot stimmt";
 return <section className="ir-net"><div className="ir-net-head"><b>Nettobetrag – Vergleich</b><span className={"ir-net-state "+state}>{label}</span>{review.status!=="approved"&&<button type="button" className="ir-primary" disabled={busy||!review.offer_name} onClick={onCompare}>{busy?"Läuft …":"↻ Vergleichen"}</button>}</div>
 <div className="ir-net-values">
  <div><small>Angebot netto</small><strong title={f?.offer_evidence}>{money(f?.offer_cents)}</strong></div>
  <div><small>Solstone – Soll-Rechnung netto</small><strong>{money(f?.expected_cents)}</strong>{f&&f.expected_cents===null&&<small title="Belegbarer Teil">Teil: {money(f.known_cents)}</small>}</div>
  <div><small>{hasInvoice?"Aktuelle Rechnung netto":"Referenz: Angebot netto"}</small><strong title={hasInvoice?f?.invoice_evidence:f?.offer_evidence}>{money(hasInvoice?f?.invoice_cents:f?.offer_cents)}</strong></div>
  <div className={"ir-net-diff "+state}><small>Differenz (Referenz − Soll)</small><strong>{typeof diff==="number"&&diff>0?"+":""}{money(diff)}</strong></div>
 </div>
 {f&&<div className="ir-net-values"><div><small>Material netto laut Angebot (separat belegt)</small><strong title={f.offer_material_evidence}>{money(f.offer_material_cents)}</strong></div>{hasInvoice&&<div><small>Material netto laut Rechnung (separat belegt)</small><strong title={f.invoice_material_evidence}>{money(f.invoice_material_cents)}</strong></div>}</div>}
 {f&&<span className="ir-net-note" title={unknown?"Sollsumme nur bei vollständigen Mengen, Preisen, Nachweisen und Rabatten.":"Netto vor USt. und Anzahlungen."}>{unknown?f.unknown_count+" offene Rechenpositionen":f.open_positions>0?f.open_positions+" offene Mengenpositionen":""}</span>}
 {f&&<details className="ir-net-breakdown"><summary>Berechnungsgrundlagen anzeigen</summary><div className="ir-net-lines">{f.lines.map((l,i)=><div key={i}><span><b>{l.position} · {l.description}</b><small>{l.basis==="unit"?l.quantity+" × "+l.unit_net+" € netto":l.basis==="fixed"?"Vereinbarter Pauschalbetrag":l.basis==="excluded"?"Nicht separat berechnet":"Nicht belegt"} · {l.evidence}</small></span><b>{money(l.expected_cents)}</b></div>)}{f.adjustments.map((a,i)=><div key={"a"+i}><span>{a.description}<small>{a.evidence}</small></span><b>{money(a.expected_cents)}</b></div>)}</div></details>}
 </section>;
}
export default function InvoiceReviewWorkspace({initialSite="",finalReview=false}:{initialSite?:string;finalReview?:boolean}){
  const [sites,setSites]=useState<Site[]>([]);
  const [site,setSite]=useState(initialSite);
  const [detail,setDetail]=useState<Detail|null>(null);
  const [busy,setBusy]=useState(!!initialSite);
  const [comparing,setComparing]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [confirmApproval,setConfirmApproval]=useState(false);
  const invoiceInput=useRef<HTMLInputElement>(null);
  const [resultView,setResultView]=useState<ResultView>("table");
  const review=detail?.review;
  const processing=review?.status==="pending"&&!!review.processing_started_at&&Date.now()-Date.parse(review.processing_started_at)<310000;
  useEffect(()=>{if(!initialSite)return;let active=true;setBusy(true);request(undefined,initialSite).then(d=>{if(active)setDetail(d);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[initialSite]);
  useEffect(()=>{if(finalReview)return;let active=true;const refresh=()=>request().then(d=>{if(active)setSites(d.sites??[]);}).catch(e=>{if(active)setError(e.message);});void refresh();window.addEventListener("focus",refresh);const timer=window.setInterval(refresh,30000);return()=>{active=false;window.removeEventListener("focus",refresh);window.clearInterval(timer);};},[finalReview]);
  useEffect(()=>{
    if(!site||(!comparing&&review?.status!=="pending"))return;
    let active=true,inFlight=false;
    const poll=async()=>{
      if(!active||inFlight)return;
      inFlight=true;
      try{
        const d:Detail=await request(undefined,site);
        if(!active)return;
        // The signed PDF URLs change with every request. Keep the existing
        // document frames and frozen report while polling the review result.
        setDetail(previous=>{
          if(!previous||String(previous.review?.baustelle_id)!==site||previous.review?.id!==d.review?.id)return previous;
          if(previous.review?.status==="approved")return previous;
          if(previous.review?.updated_at&&d.review?.updated_at&&Date.parse(d.review.updated_at)<Date.parse(previous.review.updated_at))return previous;
          if(previous.review?.updated_at===d.review?.updated_at&&previous.review?.status===d.review?.status)return previous;
          return {...previous,review:d.review};
        });
      }catch{}finally{inFlight=false;}
    };
    void poll();const id=window.setInterval(poll,3000);
    return()=>{active=false;window.clearInterval(id);};
  },[site,review?.status,finalReview,comparing]);
  async function choose(value:string){setResultView("table");setSite(value);setDetail(null);setError("");setMessage("");setConfirmApproval(false);if(!value)return;setBusy(true);try{setDetail(await request({action:"open",site:value}));}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  async function action(name:string,extra:Record<string,unknown>={}){if(!review||busy)return;setBusy(true);if(name==="start"){setComparing(true);setConfirmApproval(false);}setError("");setMessage("");try{const d=await request({action:name,site,id:review.id,...extra});setDetail(previous=>name==="start"&&previous?{...previous,review:d.review}:d);if(name==="start"){if(d.review?.processing_error)setError(d.review.processing_error);else if(d.review?.status==="completed")setMessage("Prüfung abgeschlossen. Ergebnis bitte kontrollieren.");}if(name==="approve"){setSites(previous=>previous.filter(s=>String(s.id)!==site));setMessage("Rechnung freigegeben. Die Kalkulation folgt als nächster Schritt.");}setConfirmApproval(false);}catch(e){setError((e as Error).message);if(name==="start"){try{const d=await request(undefined,site);setDetail(previous=>previous?{...previous,review:d.review}:d);}catch{}}}finally{setBusy(false);if(name==="start")setComparing(false);}}
  async function upload(kind:"offer"|"invoice",file:File){
    if(!review||busy||processing||!(review.status==="draft"||(kind==="invoice"&&review.status==="completed")))return;
    if(!file.name.toLowerCase().endsWith(".pdf")||file.size>20971520||file.size===0||!(await file.slice(0,1024).text()).includes("%PDF-")){setError("Bitte ein gültiges PDF bis 20 MB auswählen.");return;}
    setBusy(true);setError("");setMessage("");try{const s=await request({action:"sign",site,id:review.id,kind});
      const {error:err}=await supabase.storage.from("invoice-review-private").uploadToSignedUrl(s.path,s.token,file,{contentType:"application/pdf"});
      if(err)throw err;
      setDetail(await request({action:"attach",site,id:review.id,kind,path:s.path,name:file.name,expectedUpdatedAt:s.updated_at}));setConfirmApproval(false);setMessage(kind==="invoice"?"Neue Rechnung gespeichert. Bitte Vergleichen wählen.":"PDF gespeichert.");
    }catch(e){setError(e instanceof Error?e.message:"Upload fehlgeschlagen.");}finally{setBusy(false);}
  }
  async function downloadPackage(){if(!detail||busy)return;setBusy(true);setError("");try{const zip=new JSZip();zip.file("Baustellenbericht.json",JSON.stringify(detail.report,null,2));for(const [url,name] of ([[detail.offerUrl,"Angebot.pdf"],[detail.invoiceUrl,"Rechnung.pdf"]] as const))if(url){const res=await fetch(url);if(!res.ok)throw Error("PDF konnte nicht geladen werden.");zip.file(name,await res.blob());}saveBlob(await zip.generateAsync({type:"blob"}),"Rechnungspruefung-"+site+".zip");}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  function startReview(){if(!review||busy||processing)return;void action("start",{acceptApiCosts:true});}
  const draft=review?.status==="draft";
  return <main className={"ir-workspace"+(finalReview?" ir-final-workspace":"")}>
    <header className="ir-nav"><Link href={finalReview?"/rechnungspruefung?site="+encodeURIComponent(site):"/dashboard"}>{finalReview?"← Rechnungsprüfung":"← Dashboard"}</Link><span className="ir-separator">/</span><span>{finalReview?"Visuelle Rechnungsprüfung":"Rechnungsprüfung"}</span><span className="ir-navend">SOLSTONE · ADMIN</span></header>
    {!finalReview&&<><div className="ir-toolbar"><div className="ir-select"><label htmlFor="ir-site">Baustelle aus dem Archiv</label><select id="ir-site" value={sites.some(s=>String(s.id)===site)?site:""} disabled={busy} onChange={e=>void choose(e.target.value)}><option value="">Baustelle auswählen …</option>{sites.map(s=><option key={s.id} value={s.id}>{s.review_date.split("-").reverse().join(".")} · {s.naziv}{s.lokacija?" – "+s.lokacija:""}{s.date_source==="last_work"?" (letzter Arbeitstag)":""}</option>)}</select></div>
      {review&&<span className={"ir-status "+review.status}>{processing?"Prüfung läuft …":review.processing_error?"Prüfung fehlgeschlagen":statusText[review.status]}</span>}
      {detail&&<div className="ir-actions"><button disabled={busy} onClick={()=>void downloadPackage()}>↓ Unterlagen</button><button disabled={busy} onClick={()=>request(undefined,site).then(setDetail).catch(e=>setError(e.message))}>↻ Aktualisieren</button><button className="ir-primary" disabled={busy||processing||(!draft&&review?.status!=="pending")||!review?.offer_name} onClick={startReview}>{busy||processing?"Prüfung läuft …":"▶ Prüfung starten"}</button></div>}
    </div></>}
    {error&&<div role="alert" className="ir-error">{error}</div>}{message&&<div role="status" className="ir-message">{message}</div>}
    {!finalReview?<>
    <section className="ir-grid">
      <section className="ir-panel"><h2><span>01</span> Baustellenbericht</h2><div className="ir-paneltools">{detail?<><a target="_blank" rel="noreferrer" href={"/baustellen/archiv/"+site}>Archivbericht ↗</a><button onClick={()=>saveBlob(new Blob([JSON.stringify(detail.report,null,2)],{type:"application/json"}),"Baustellenbericht-"+site+".json")}>↓ Daten</button></>:<span>Aus dem Archiv</span>}</div>{detail?<ReportPaper report={detail.report}/>:<Paper><div className="ir-empty"><div className="ir-fileicon">▤</div><b>Baustelle auswählen</b><span>Der Bericht erscheint automatisch.</span></div></Paper>}</section>
      <section className="ir-panel"><h2><span>02</span> Angebot</h2><FilePaper url={detail?.offerUrl??null} name={review?.offer_name??null} label="Angebot" disabled={busy||!draft} onFile={f=>void upload("offer",f)}/></section>
      <section className="ir-panel"><h2><span>03</span> Vergleich / Prüfung</h2><div className="ir-paneltools"><div className="ir-viewtoggle" role="group" aria-label="Ansicht"><button type="button" aria-pressed={resultView==="table"} onClick={()=>setResultView("table")}>▦ Tabelle</button><button type="button" aria-pressed={resultView==="detail"} onClick={()=>setResultView("detail")}>☰ Ausführlich</button></div>{review?.status==="completed"&&<button disabled={busy} onClick={()=>{if(window.confirm("Prüfung zurücksetzen? Das aktuelle Ergebnis wird ersetzt."))void action("reopen");}}>Erneut prüfen</button>}</div><ResultPaper review={review??null} view={resultView}/></section>
      <section className="ir-panel"><h2><span>04</span> Rechnung <small>optional</small></h2><FilePaper url={detail?.invoiceUrl??null} name={review?.invoice_name??null} label="Rechnung" disabled={busy||!draft} onFile={f=>void upload("invoice",f)}/></section>
    </section>
    {review?.status==="completed"&&<footer className="ir-approval"><span>Prüfung abgeschlossen – Rechnung und Ergebnis nebeneinander kontrollieren.</span>{review.result&&!busy?<Link className="ir-button ir-primary" href={"/rechnungspruefung/freigabe/"+encodeURIComponent(site)}>{review.invoice_name?"✓ Rechnung freigeben":"Nettovergleich öffnen"}</Link>:<small>Ein Prüfergebnis muss vorliegen.</small>}</footer>}
    {review?.status==="approved"&&<footer className="ir-approval"><b>✓ Rechnung freigegeben</b><Link className="ir-button" href={"/rechnungspruefung/freigabe/"+encodeURIComponent(site)}>Prüfergebnis ansehen</Link></footer>}
    </>:<>
      <div className="ir-final-toolbar"><div><b>{detail?.report.site.name||"Visuelle Rechnungsprüfung"}</b>{detail?.report.site.location&&<span> · {detail.report.site.location}</span>}</div>{review&&<span className={"ir-status "+review.status}>{statusText[review.status]}</span>}</div>
      {busy&&!detail?<p>Prüfung wird geladen …</p>:!detail||!review?<p>Für die visuelle Kontrolle muss eine Baustelle ausgewählt sein. <Link href={"/rechnungspruefung?site="+encodeURIComponent(site)}>Zurück zur Rechnungsprüfung</Link></p>:<>
        <section className="ir-final-grid">
          <section className="ir-panel"><h2><span>01</span> Prüftabelle</h2><div className="ir-paneltools"><span>Positionen und Mengen</span><div className="ir-viewtoggle" role="group" aria-label="Ansicht"><button type="button" aria-pressed={resultView==="table"} onClick={()=>setResultView("table")}>▦ Tabelle</button><button type="button" aria-pressed={resultView==="detail"} onClick={()=>setResultView("detail")}>☰ Ausführlich</button></div></div><ResultPaper review={comparing&&review.status==="completed"?{...review,status:"pending",result:null,processing_started_at:new Date().toISOString()}:review} view={resultView}/></section>
          <section className="ir-panel"><h2><span>02</span> {review.invoice_name?"Rechnung":"Angebot (keine Rechnung)"}</h2><div className="ir-paneltools"><span className="ir-final-filename">{review.invoice_name||review.offer_name}</span><div className="ir-final-docactions">
            {(detail.invoiceUrl||(!review.invoice_name&&detail.offerUrl))&&<a href={detail.invoiceUrl||detail.offerUrl||"#"} target="_blank" rel="noreferrer">PDF öffnen ↗</a>}
            <input ref={invoiceInput} type="file" accept="application/pdf,.pdf" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void upload("invoice",f);}}/>
            {review.status!=="approved"&&<button type="button" disabled={busy||processing||!["draft","completed"].includes(review.status)} onClick={()=>invoiceInput.current?.click()}>↑ Neue Rechnung hochladen</button>}
            {!!review.invoice_revisions?.some(r=>r.has_pdf)&&<select aria-label="Frühere Rechnungen" value="" onChange={e=>{if(e.target.value!=="")window.open(endpoint+"?site="+encodeURIComponent(site)+"&revision="+encodeURIComponent(e.target.value),"_blank","noopener,noreferrer");}}><option value="">Frühere Rechnungen</option>{review.invoice_revisions.filter(r=>r.has_pdf).map(r=><option key={r.index} value={r.index}>{r.invoice_name} · {new Date(r.replaced_at).toLocaleString("de-AT")}</option>)}</select>}
          </div></div>{(detail.invoiceUrl||(!review.invoice_name&&detail.offerUrl))?<CleanPdfPreview url={(detail.invoiceUrl||detail.offerUrl)!} label={review.invoice_name?"Rechnung":"Angebot"}/>:<Paper><div className="ir-empty">PDF-Vorschau nicht verfügbar. Bitte Seite neu laden.</div></Paper>}</section>
        </section>
        <NetComparison review={review} busy={comparing||processing} onCompare={startReview}/>
        {review.status==="completed"&&!comparing?<footer className="ir-approval"><label><input type="checkbox" checked={confirmApproval} onChange={e=>setConfirmApproval(e.target.checked)} disabled={busy||!detail.invoiceUrl}/> Ich habe die Rechnung visuell geprüft und bestätige die Korrektheit.</label><button type="button" className="ir-primary" disabled={busy||!confirmApproval||!detail.invoiceUrl} onClick={()=>void action("approve",{confirm:confirmApproval,expectedUpdatedAt:review.updated_at})}>✓ Rechnung endgültig freigeben</button></footer>:review.status==="approved"?<footer className="ir-approval"><b>✓ Rechnung freigegeben</b><span>Kalkulation – nächster Ausbauschritt</span></footer>:null}
      </>}
    </>}
    <style>{`
      .ir-workspace{box-sizing:border-box;min-height:100dvh;background:#101316;color:#e5e9ef;padding:14px 18px;font:14px/1.45 system-ui,sans-serif}
      .ir-workspace *{box-sizing:border-box}
      .ir-nav{display:flex;align-items:center;gap:12px;font-size:14px;padding:3px 0 15px;border-bottom:1px solid #30363c}
      .ir-nav a,.ir-workspace a{color:#9fc7ee;text-decoration:none}.ir-navend{margin-left:auto;color:#8794a2;font-size:10px;letter-spacing:1.6px}.ir-separator{color:#606a73}
      .ir-toolbar{display:flex;align-items:flex-end;gap:14px;padding:15px 0;flex-wrap:wrap}.ir-select{display:flex;flex-direction:column;gap:5px;flex:1;min-width:240px;max-width:620px}.ir-select label{font-size:12px;color:#b1bfcb}.ir-select select,.ir-settings input,.ir-prompt{width:100%;background:#1d252c;color:#f3f5f7;border:1px solid #45535e;border-radius:7px;padding:10px;font:inherit}.ir-actions{display:flex;gap:7px;margin-left:auto;flex-wrap:wrap}
      .ir-workspace button,.ir-button{border:1px solid #45535e;border-radius:6px;padding:8px 11px;background:#232c34;color:#edf2f7;font:600 12px/1.3 system-ui;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}.ir-workspace button:disabled{opacity:.42;cursor:not-allowed}.ir-workspace .ir-primary{background:#087e70;border-color:#169789;color:#fff}.ir-status{border-radius:5px;padding:8px 12px;background:#26323c;font-size:12px;font-weight:650}.ir-status.pending{background:#573e15;color:#ffdd9b}.ir-status.completed,.ir-status.approved{background:#174a39;color:#b7f4d0}
      .ir-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:start}.ir-panel{min-width:0;background:#191e23;border:1px solid #303a43;border-radius:8px;padding:10px;overflow:hidden}.ir-panel>h2{display:flex;align-items:center;gap:8px;font-size:14px;margin:0 0 8px;font-weight:700;white-space:normal}.ir-panel>h2 span{font-size:10px;letter-spacing:1px;color:#94a3b8}.ir-panel>h2 small{margin-left:auto;font-size:10px;color:#9aa7b2;font-weight:400}.ir-paneltools{display:flex;justify-content:space-between;align-items:center;gap:6px;min-height:35px;font-size:11px;color:#aab8c5;margin-bottom:8px;flex-wrap:wrap}.ir-paneltools button{padding:5px 8px;font-size:11px}
      .ir-paper{position:relative;width:100%;aspect-ratio:210/297;background:#fff;color:#252c33;border-radius:3px;box-shadow:0 2px 6px #0005;padding:clamp(10px,1vw,20px);overflow:auto;font:12px/1.4 Arial,sans-serif}.ir-paper h2{font-size:18px;margin:12px 0 7px;overflow-wrap:anywhere}.ir-paper h3{font-size:12px;margin:15px 0 6px;color:#2d3b48}.ir-paper p{margin:5px 0;overflow-wrap:anywhere}.ir-docbrand{font-size:12px;font-weight:800;letter-spacing:.7px;border-bottom:2px solid #0f766e;padding-bottom:7px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px}.ir-docbrand span{font-size:9px;color:#687581}.ir-stats{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0;font-size:10px}.ir-stats span{background:#edf3f6;padding:6px;border-radius:4px}.ir-paper table{width:100%;border-collapse:collapse;font-size:10px;table-layout:fixed}.ir-paper th,.ir-paper td{border-bottom:1px solid #e1e6eb;padding:4px;text-align:left;overflow-wrap:anywhere;vertical-align:top}.ir-paper th{background:#edf2f6}.ir-paper .ir-pdf{padding:0}.ir-pdf{padding:0}.ir-pdf iframe{display:block;width:100%;height:100%;border:0}.ir-empty{height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:10px;color:#6b7783;padding:10px}.ir-empty b{font-size:14px;color:#35414b}.ir-empty .ir-fileicon{font-size:44px;line-height:1;color:#9aabb8}.ir-empty button{background:#e5edf3;color:#334155;border-color:#c3d0db}.ir-filename{font-size:11px;color:#aab8c5;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:8px}
      .ir-summary{display:flex;gap:4px;flex-wrap:wrap;margin:8px 0}.ir-summary span{font-size:10px;border:1px solid #dfe5eb;padding:4px;border-radius:4px}.ir-result{padding:8px;margin:8px 0;background:#f3f5f7;border-left:3px solid}.ir-result h3{margin:5px 0}.ir-result small{color:#52616e;overflow-wrap:anywhere}.ir-error,.ir-message{padding:9px 12px;border-radius:6px;margin-bottom:10px}.ir-error{background:#521f26;color:#ffd9df}.ir-message{background:#163b35;color:#b8f1dd}.ir-handoff,.ir-approval,.ir-settings{display:flex;align-items:center;flex-wrap:wrap;gap:9px;padding:10px 12px;background:#1a2930;border:1px solid #34525a;border-radius:7px;margin-bottom:12px}.ir-handoff div{margin-right:auto}.ir-handoff small{display:block;color:#a4b9c3;font-size:11px}.ir-approval{margin-top:12px}.ir-approval label{display:flex;align-items:center;gap:7px;flex:1}.ir-settings label{flex:1;min-width:240px;font-size:12px}.ir-prompt{min-height:160px;margin-bottom:10px}
      .ir-viewtoggle{display:flex;gap:3px;flex-wrap:wrap}.ir-viewtoggle button[aria-pressed=true]{background:#087e70;border-color:#169789;color:#fff}.ir-viewtoggle button{padding:5px 7px}.ir-qty-scroll{overflow-x:auto}.ir-paper .ir-qty-table{font-size:10px;line-height:1.35;table-layout:fixed;min-width:290px}.ir-paper .ir-qty-table th,.ir-paper .ir-qty-table td{padding:6px 3px;vertical-align:top;word-break:normal;overflow-wrap:anywhere}.ir-paper .ir-qty-table th{font-size:9px;white-space:normal;color:#334155}.ir-qty-ok{color:#166534;background:#e8f5e9;font-weight:650}.ir-qty-bad{color:#b91c1c;background:#fee2e2;font-weight:700}.ir-qty-warn{color:#92400e;background:#fff2d6}.ir-qty-extra{color:#1d4ed8;background:#eaf1ff}.ir-qty-legacy{color:#64748b}.ir-paper .ir-qty-status{text-align:center;font-weight:800;font-size:12px}.ir-pos-link,.ir-extra-label{display:block;color:#1d4ed8;font-size:9px;font-weight:650}.ir-paper .ir-issue-heading{color:#b91c1c;border-bottom:1px solid #e5e7eb;padding-bottom:5px}.ir-paper .ir-extra-heading{color:#1d4ed8;border-bottom:1px solid #e5e7eb;padding-bottom:5px}.ir-issue{border-left:3px solid;margin:6px 0;padding:6px 8px;background:#f5f7f9;font-size:11px;overflow-wrap:anywhere}.ir-issue div{margin-top:3px}.ir-no-issues{color:#166534}.ir-legacy{padding:7px;background:#fef3c7;color:#78350f;border-radius:4px;font-size:11px}
      .ir-final-workspace{display:flex;flex-direction:column;gap:10px;height:100dvh;min-height:0;overflow:hidden}.ir-final-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-shrink:0;padding:4px 0}.ir-final-toolbar b{font-size:17px}.ir-final-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.ir-final-grid>.ir-panel{display:flex;flex-direction:column;min-height:0}.ir-final-grid .ir-paper{flex:1;min-height:0;aspect-ratio:auto;font-size:14px;padding:18px}.ir-final-grid .ir-pdf{padding:0}.ir-final-grid .ir-qty-table{font-size:13px}.ir-final-grid .ir-qty-table th{font-size:12px}.ir-final-grid .ir-qty-table td,.ir-final-grid .ir-qty-table th{padding:9px 6px}.ir-final-grid .ir-qty-status{font-size:15px}.ir-final-grid .ir-issue{font-size:13px}.ir-final-grid .ir-pos-link,.ir-final-grid .ir-extra-label{font-size:11px}.ir-final-workspace .ir-approval{flex-shrink:0;margin:0}.ir-final-filename{min-width:0;overflow-wrap:anywhere}.ir-final-grid .ir-paneltools{flex-shrink:0}.ir-final-grid .ir-qty-table thead th{position:sticky;top:0;background:#edf2f6}
      @media(max-width:750px){.ir-final-workspace{height:auto;min-height:100dvh;overflow:visible}.ir-final-grid{grid-template-columns:1fr}.ir-final-grid .ir-paper{height:65vh;flex:none}.ir-final-grid .ir-qty-table{font-size:11px}}
      .ir-final-docactions{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.ir-final-docactions select{max-width:180px;background:#232c34;color:#edf2f7;border:1px solid #45535e;border-radius:6px;padding:5px;font:inherit}.ir-net{flex-shrink:0;border:1px solid #34525a;border-radius:7px;background:#19262c;padding:9px 12px}.ir-net-head{display:flex;gap:12px;align-items:center;margin-bottom:8px}.ir-net-head button{margin-left:auto}.ir-net-state{font-size:12px;font-weight:700}.ir-net-values{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.ir-net-values>div{background:#12191f;border:1px solid #35424b;padding:7px 10px;border-radius:5px;min-width:0}.ir-net-values small{display:block;color:#aab8c5;font-size:11px}.ir-net-values strong{display:block;font-size:clamp(16px,1.4vw,25px);font-variant-numeric:tabular-nums;white-space:nowrap;margin-top:3px}.ir-net-state.ok,.ir-net-diff.ok strong{color:#86efac}.ir-net-state.bad,.ir-net-diff.bad strong{color:#fca5a5}.ir-net-state.warn,.ir-net-diff.warn strong{color:#fcd34d}.ir-net-note{display:block;color:#aab8c5;margin-top:6px}.ir-net-breakdown{font-size:11px;color:#aab8c5;margin-top:4px}.ir-net-breakdown summary{cursor:pointer}.ir-net-lines{max-height:160px;overflow:auto}.ir-net-lines>div{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #35424b;padding:5px 0}.ir-net-lines small{display:block;max-width:800px}.ir-net-lines>div>b{white-space:nowrap}.ir-final-grid{min-height:180px}
      @media(max-width:750px){.ir-net-values{grid-template-columns:repeat(2,minmax(0,1fr))}.ir-net-head{flex-wrap:wrap}.ir-net-head button{margin-left:0}}
      .ir-final-workspace{gap:5px;padding-top:7px;padding-bottom:7px}.ir-final-workspace .ir-nav{padding:0 0 5px}.ir-final-toolbar{padding:0;min-height:24px}.ir-final-toolbar b{font-size:14px}.ir-final-toolbar .ir-status{padding:3px 7px}.ir-final-workspace .ir-panel{padding:7px}.ir-final-grid .ir-paneltools{min-height:24px;margin-bottom:4px}.ir-final-grid .ir-panel h2{margin-bottom:3px}.ir-final-workspace .ir-approval{padding:3px 7px;gap:6px;min-height:28px;font-size:11px}.ir-final-workspace .ir-approval button{padding:4px 8px;font-size:11px}.ir-net{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:3px 6px;position:relative}.ir-net-head{display:contents}.ir-net-head>b{display:none}.ir-net-head>.ir-net-state{order:2;font-size:10px;max-width:150px}.ir-net-head>button{order:3;margin:0;padding:4px 7px;font-size:11px}.ir-net-values{flex:1;min-width:0;gap:4px;order:1}.ir-net-values>div{padding:2px 6px;border:0;background:transparent;border-right:1px solid #35424b;border-radius:0;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ir-net-values small{font-size:10px;line-height:1.15}.ir-net-values strong{font-size:15px;line-height:1.15;margin:0}.ir-net-note{order:4;display:inline;margin:0;font-size:10px}.ir-net-breakdown{order:5;margin:0;font-size:10px}.ir-net-breakdown[open]{flex-basis:100%}.ir-net-lines{max-height:100px}
      @media(max-width:1100px){.ir-net-values{flex-basis:100%}.ir-net-values>div{display:block}.ir-net-values strong{font-size:14px}}
      @media(min-width:1600px){.ir-workspace{padding:14px 24px}.ir-grid{gap:14px}.ir-panel{padding:12px}.ir-paper{font-size:13px}.ir-paper table{font-size:11px}}
      @media(max-width:1050px){.ir-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:550px){.ir-workspace{padding:10px}.ir-grid{grid-template-columns:minmax(0,1fr)}.ir-navend{display:none}.ir-select{min-width:100%}.ir-actions{margin-left:0}}
    `}</style>
  </main>;
}
