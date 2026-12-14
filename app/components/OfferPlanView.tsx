"use client";
import {useEffect,useState} from "react";
type Actual={id:number;roomId:number;kind:string;name:string;unit:string;quantity:number;worker?:string;date?:string};
type Row={position:string;roomName?:string;roomId?:number;name:string;unit:string;quantity:number;kind:string;names?:Record<string,string>;actual?:number|null;entries?:Actual[]};
const labels:Record<string,string[]>={
 ba:["Planirani materijal iz ponude","Planirani radovi iz ponude","Ponuda / stvarni unosi","Planirano","Utrošeno","Preostalo","Nepovezani stvarni unosi – provjeriti","Plan nije dostupan.","Nema potvrđenog plana.","Nema pouzdano povezanog unosa","Osvježi","Zaključano"],
 de:["Geplantes Material laut Angebot","Geplante Arbeiten laut Angebot","Angebot / tatsächliche Einträge","Geplant","Verbraucht / erfasst","Verbleibend","Nicht zugeordnete Einträge – prüfen","Plan nicht verfügbar.","Kein bestätigter Plan.","Kein sicher zugeordneter Eintrag","Aktualisieren","Gesperrt"],
 cz:["Plánovaný materiál z nabídky","Plánované práce z nabídky","Nabídka / skutečné záznamy","Plánováno","Spotřebováno / zadáno","Zbývá","Nepřiřazené záznamy – zkontrolovat","Plán není dostupný.","Žádný potvrzený plán.","Bez spolehlivého přiřazení","Obnovit","Uzamčeno"],
 uz:["Taklifdagi material rejasi","Taklifdagi ish rejasi","Taklif / haqiqiy yozuvlar","Reja","Sarflangan","Qolgan","Mos kelmagan yozuvlar – tekshiring","Reja mavjud emas.","Tasdiqlangan reja yo‘q.","Moslik aniqlanmadi","Yangilash","Qulflangan"],
 en:["Planned materials from offer","Planned work from offer","Offer / actual entries","Planned","Used / recorded","Remaining","Unmatched actual entries – review","Plan unavailable.","No confirmed plan.","No reliable match","Refresh","Locked"]
};
export default function OfferPlanView({siteId,roomId,kind,lang="ba",refreshKey,canEnter=false,entryDate,onSaved}:{siteId:string;roomId?:string;kind?:"material"|"work";lang?:string;refreshKey?:unknown;canEnter?:boolean;entryDate?:string;onSaved?:()=>void}){
 const [data,setData]=useState<{rows:Row[];unmatched?:Actual[];locked:boolean}|null>(null),[error,setError]=useState(false),[refresh,setRefresh]=useState(0);
 const [quantities,setQuantities]=useState<Record<number,string>>({});
 const [busyIndex,setBusyIndex]=useState<number|null>(null);
 const [entryFeedback,setEntryFeedback]=useState("");
 const saveEntry=async(i:number,entryKind:string)=>{
  if(!roomId||!canEnter||!data?.locked||!["material","work"].includes(entryKind))return;
  const quantity=Number((quantities[i]||"").replace(",","."));
  if(!Number.isFinite(quantity)||quantity<=0){setEntryFeedback("Unesi ispravnu količinu.");return;}
  setBusyIndex(i);setEntryFeedback("");
  try{
   const response=await fetch("/api/offer-material-plan/entry",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({siteId,roomId,kind:entryKind,positionIndex:i,quantity,date:entryDate})});
   const result=await response.json();if(!response.ok)throw Error(result.error||"Unos nije spremljen.");
   setQuantities(v=>({...v,[i]:""}));
   setEntryFeedback(({ba:"Unos je spremljen i uključen u kontrolu.",de:"Eintrag gespeichert und in der Kontrolle berücksichtigt.",cz:"Záznam byl uložen a zahrnut do kontroly.",uz:"Yozuv saqlandi va nazoratga qo‘shildi.",en:"Entry saved and included in the comparison."} as Record<string,string>)[lang]||"Entry saved.");
   setRefresh(v=>v+1);onSaved?.();
  }catch(e){setEntryFeedback(e instanceof Error?e.message:"Greška pri spremanju.");}
  finally{setBusyIndex(null);}
 };
 useEffect(()=>{let active=true;setData(null);setError(false);fetch("/api/offer-material-plan?siteId="+encodeURIComponent(siteId)+(roomId?"&roomId="+encodeURIComponent(roomId):""),{cache:"no-store",credentials:"same-origin"}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{if(active)setData(x)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[siteId,roomId,refresh,refreshKey]);
 const t=labels[lang]||labels.en;const rows=(data?.rows||[]).filter(r=>!kind||r.kind===kind);const unmatched=(data?.unmatched||[]).filter(r=>!kind||r.kind===kind);const comparison=!!data&&Array.isArray(data.unmatched);
 if(roomId&&!error&&(!data||(!rows.length&&!unmatched.length)))return null;
 const n=(v:number)=>new Intl.NumberFormat(lang==="de"?"de-AT":lang==="cz"?"cs-CZ":"en",{maximumFractionDigits:3}).format(v);
 return <section style={{background:"#142033",border:"1px solid #2563eb",padding:"clamp(9px, 3vw, 14px)",borderRadius:12,margin:"12px 0",color:"#f3f4f6",maxWidth:"100%",overflowWrap:"anywhere",boxSizing:"border-box"}}>
  <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center",flexWrap:"wrap"}}><strong style={{color:"#60a5fa",fontSize:14,flex:"1 1 170px"}}>{kind==="material"?t[0]:kind==="work"?t[1]:t[2]} {data?.locked?" · "+t[11]:""}</strong><button type="button" onClick={()=>setRefresh(x=>x+1)} style={{color:"white",background:"#334155",padding:"10px 12px",minHeight:44,border:0,borderRadius:8,cursor:"pointer"}}>{t[10]}</button></div>
  {error&&<p>{t[7]}</p>}{data&&!data.locked&&<p>{t[8]}</p>}
  {entryFeedback&&<p role="status" style={{color:"#86efac"}}>{entryFeedback}</p>}
  {comparison&&unmatched.length>0&&<p style={{color:"#fbbf24",fontSize:13}}>{unmatched.length} · {t[6]}</p>}
  {rows.map((r,i)=><div key={i} style={{borderTop:"1px solid #334155",padding:"14px 0",marginTop:7}}><small style={{color:"#93c5fd"}}>{r.roomName} {r.position}</small><div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"start",flexWrap:"wrap",fontSize:14}}><span style={{flex:"1 1 195px",minWidth:0}}>{r.names?.[lang]||r.name}</span><strong style={{whiteSpace:"nowrap",fontSize:14}}>{n(r.quantity)} {r.unit}</strong></div>
   {comparison&&<>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,105px),1fr))",gap:7,marginTop:10}}>
      <div style={{background:"#1e293b",padding:"10px",borderRadius:9,minWidth:0}}><small style={{display:"block",color:"#cbd5e1"}}>{t[3]}</small><strong>{n(r.quantity)} {r.unit}</strong></div>
      <div style={{background:"#1e293b",padding:"10px",borderRadius:9,minWidth:0}}><small style={{display:"block",color:"#cbd5e1"}}>{t[4]}</small><strong>{r.actual==null?"—":n(r.actual)+" "+r.unit}</strong></div>
      <div style={{background:"#1e293b",padding:"10px",borderRadius:9,minWidth:0}}><small style={{display:"block",color:"#cbd5e1"}}>{t[5]}</small><strong style={{color:r.actual!=null&&r.actual>r.quantity?"#fca5a5":"#86efac"}}>{r.actual==null?"—":n(r.quantity-r.actual)+" "+r.unit}</strong></div>
    </div>
    {r.actual==null?<small style={{color:"#fbbf24"}}>{t[9]}</small>:<>
      {r.actual>r.quantity&&<small style={{display:"block",color:"#fca5a5",marginTop:5}}>{({ba:"Prekoračena planirana količina!",de:"Geplante Menge überschritten!",cz:"Plánované množství překročeno!",uz:"Rejalashtirilgan miqdordan oshib ketdi!",en:"Planned quantity exceeded!"} as Record<string,string>)[lang]||"Planned quantity exceeded!"}</small>}
      {r.entries&&r.entries.length>0&&<details style={{marginTop:4}}><summary>{t[4]} ({r.entries.length})</summary>{r.entries.map(a=><div key={a.id}>{a.worker||"—"} · {a.date} · {n(a.quantity)} {a.unit}</div>)}</details>}
    </>}
   </>}
   {canEnter&&roomId&&data?.locked&&r.kind===kind&&<form onSubmit={e=>{e.preventDefault();void saveEntry(i,r.kind)}} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,190px),1fr))",gap:9,alignItems:"end",marginTop:12}}>
    <label style={{fontSize:13,color:"#cbd5e1",minWidth:0}}>
      {({ba:"Nova potrošnja / izvedena količina",de:"Verbrauch / ausgeführte Menge",cz:"Spotřeba / provedené množství",uz:"Sarflangan / bajarilgan miqdor",en:"Used / completed quantity"} as Record<string,string>)[lang]||"Quantity"}
      <input type="number" step="any" min="0.001" inputMode="decimal" value={quantities[i]||""} onChange={e=>setQuantities(v=>({...v,[i]:e.target.value}))} placeholder={"0 "+r.unit} style={{display:"block",width:"100%",boxSizing:"border-box",marginTop:5,minHeight:46,padding:"11px 12px",fontSize:16,background:"#0f172a",color:"#fff",border:"1px solid #475569",borderRadius:8}}/>
    </label>
    <button type="submit" disabled={busyIndex!==null||!(Number((quantities[i]||"").replace(",","."))>0)} style={{background:"#166534",color:"#fff",border:0,borderRadius:8,padding:"12px 16px",fontSize:15,fontWeight:700,minHeight:46,width:"100%",cursor:"pointer",opacity:busyIndex !== null ? 0.6 : 1}}>{busyIndex===i?"…":({ba:"Dodaj unos",de:"Eintrag speichern",cz:"Uložit záznam",uz:"Kiritishni saqlash",en:"Save entry"} as Record<string,string>)[lang]||"Save"}</button>
   </form>}
  </div>)}
  {comparison&&unmatched.length>0&&<details style={{marginTop:12}}><summary style={{color:"#fbbf24"}}>{t[6]} ({unmatched.length})</summary>{unmatched.map(a=><div key={a.kind+"-"+a.id} style={{borderTop:"1px solid #334155",padding:"6px 0"}}>{a.name} · {n(a.quantity)} {a.unit} · {a.worker||"—"} · {a.date}</div>)}</details>}
 </section>;
}
