"use client";
import {useEffect,useState} from "react";
type Actual={id:number;roomId:number;kind:string;name:string;unit:string;quantity:number;worker?:string;date?:string};
type Row={position:string;roomName?:string;roomId?:number;name:string;unit:string;quantity:number;kind:string;names?:Record<string,string>;actual?:number|null;entries?:Actual[]};
const labels:Record<string,string[]>={
 ba:["Planirani materijal iz ponude","Planirani radovi iz ponude","Ponuda / stvarni unosi","Ponuda","Uneseno","Razlika","Nepovezani stvarni unosi – provjeriti","Plan nije dostupan.","Nema potvrđenog plana.","Nema pouzdanog podudaranja","Osvježi","Zaključano"],
 de:["Geplantes Material laut Angebot","Geplante Arbeiten laut Angebot","Angebot / tatsächliche Einträge","Angebot","Erfasst","Differenz","Nicht zugeordnete Einträge – prüfen","Plan nicht verfügbar.","Kein bestätigter Plan.","Keine sichere Zuordnung","Aktualisieren","Gesperrt"],
 cz:["Plánovaný materiál z nabídky","Plánované práce z nabídky","Nabídka / skutečné záznamy","Nabídka","Zadáno","Rozdíl","Nepřiřazené záznamy – zkontrolovat","Plán není dostupný.","Žádný potvrzený plán.","Bez spolehlivého přiřazení","Obnovit","Uzamčeno"],
 uz:["Taklifdagi material rejasi","Taklifdagi ish rejasi","Taklif / haqiqiy yozuvlar","Taklif","Kiritilgan","Farq","Mos kelmagan yozuvlar – tekshiring","Reja mavjud emas.","Tasdiqlangan reja yo‘q.","Moslik aniqlanmadi","Yangilash","Qulflangan"],
 en:["Planned materials from offer","Planned work from offer","Offer / actual entries","Offer","Recorded","Difference","Unmatched actual entries – review","Plan unavailable.","No confirmed plan.","No reliable match","Refresh","Locked"]
};
export default function OfferPlanView({siteId,roomId,kind,lang="ba",refreshKey}:{siteId:string;roomId?:string;kind?:"material"|"work";lang?:string;refreshKey?:unknown}){
 const [data,setData]=useState<{rows:Row[];unmatched?:Actual[];locked:boolean}|null>(null),[error,setError]=useState(false),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let active=true;setData(null);setError(false);fetch("/api/offer-material-plan?siteId="+encodeURIComponent(siteId)+(roomId?"&roomId="+encodeURIComponent(roomId):""),{cache:"no-store",credentials:"same-origin"}).then(async r=>{if(!r.ok)throw Error();return r.json()}).then(x=>{if(active)setData(x)}).catch(()=>{if(active)setError(true)});return()=>{active=false}},[siteId,roomId,refresh,refreshKey]);
 const t=labels[lang]||labels.en;const rows=(data?.rows||[]).filter(r=>!kind||r.kind===kind);const unmatched=(data?.unmatched||[]).filter(r=>!kind||r.kind===kind);const comparison=!!data&&Array.isArray(data.unmatched);
 if(roomId&&!error&&(!data||(!rows.length&&!unmatched.length)))return null;
 const n=(v:number)=>new Intl.NumberFormat(lang==="de"?"de-AT":lang==="cz"?"cs-CZ":"en",{maximumFractionDigits:3}).format(v);
 return <section style={{background:"#142033",border:"1px solid #2563eb",padding:12,borderRadius:12,margin:"12px 0",color:"#f3f4f6"}}>
  <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center"}}><strong style={{color:"#60a5fa"}}>{kind==="material"?t[0]:kind==="work"?t[1]:t[2]} {data?.locked?" · "+t[11]:""}</strong><button type="button" onClick={()=>setRefresh(x=>x+1)} style={{color:"white",background:"#334155",padding:"6px 9px",borderRadius:6}}>{t[10]}</button></div>
  {error&&<p>{t[7]}</p>}{data&&!data.locked&&<p>{t[8]}</p>}
  {rows.map((r,i)=><div key={i} style={{borderTop:"1px solid #334155",padding:"8px 0",marginTop:5}}><small style={{color:"#93c5fd"}}>{r.roomName} {r.position}</small><div style={{display:"flex",justifyContent:"space-between",gap:10}}><span>{r.names?.[lang]||r.name}</span><strong style={{whiteSpace:"nowrap"}}>{n(r.quantity)} {r.unit}</strong></div>
   {comparison&&<><div style={{fontSize:13,marginTop:4}}>{t[3]}: {n(r.quantity)} {r.unit} · {t[4]}: {r.actual==null?"—":n(r.actual)+" "+r.unit} · {t[5]}: {r.actual==null?"—":n(r.actual-r.quantity)+" "+r.unit}</div>{r.actual==null?<small style={{color:"#fbbf24"}}>{t[9]}</small>:<details><summary>{t[4]} ({r.entries?.length||0})</summary>{r.entries?.map(a=><div key={a.id}>{a.worker||"—"} · {a.date} · {n(a.quantity)} {a.unit}</div>)}</details>}</>}
  </div>)}
  {comparison&&unmatched.length>0&&<details style={{marginTop:12}}><summary style={{color:"#fbbf24"}}>{t[6]} ({unmatched.length})</summary>{unmatched.map(a=><div key={a.kind+"-"+a.id} style={{borderTop:"1px solid #334155",padding:"6px 0"}}>{a.name} · {n(a.quantity)} {a.unit} · {a.worker||"—"} · {a.date}</div>)}</details>}
 </section>;
}
