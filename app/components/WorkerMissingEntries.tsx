"use client";
import {useEffect,useRef,useState} from "react";
import {usePathname} from "next/navigation";
import {readAppLanguage,type AppLanguage} from "../lib/language";
import {playNotificationToneAsync} from "../lib/notification-audio";
type Alert={kind:"hours"|"productivity";date:string;siteId:number|null;site:string};
const labels={
 de:["Fehlende Einträge","Arbeitsstunden fehlen","Produktivität fehlt","Bitte fehlende Einträge ergänzen.","Arbeitsstunden eintragen","Produktivität eintragen","Erneut prüfen"],
 ba:["Nedostaju unosi","Nedostaju radni sati","Nedostaje produktivnost","Molimo dopunite nedostajuće unose.","Unesi radne sate","Unesi produktivnost","Provjeri ponovo"],
 uz:["Yetishmayotgan yozuvlar","Ish soatlari kiritilmagan","Unumdorlik kiritilmagan","Iltimos, yetishmayotgan yozuvlarni kiriting.","Ish soatlarini kiritish","Unumdorlikni kiritish","Qayta tekshirish"],
 cz:["Chybějící záznamy","Chybí pracovní hodiny","Chybí produktivita","Doplňte chybějící záznamy.","Zadat hodiny","Zadat produktivitu","Zkontrolovat znovu"],
 en:["Missing entries","Missing work hours","Missing productivity","Please complete the missing entries.","Enter work hours","Enter productivity","Check again"]
};
const alertKey=(a:Alert)=>JSON.stringify([a.kind,a.date,a.siteId]);
const storageKey=(id:string)=>"solstone_missing_ack_v2:"+id;
function loadAcknowledged(id:string):Set<string>{
 try{const values=JSON.parse(localStorage.getItem(storageKey(id))||"[]");return new Set(Array.isArray(values)?values.filter((v:unknown)=>typeof v==="string"):[]);}catch{return new Set();}
}
export default function WorkerMissingEntries(){
 const path=usePathname();
 const [alerts,setAlerts]=useState<Alert[]>([]);
 const [lang,setLang]=useState<AppLanguage>("de");
 const [retry,setRetry]=useState(0);
 const sounded=useRef(false);
 const pending=useRef(false);
 const playing=useRef(false);
 const userId=useRef("");
 const acknowledged=useRef(new Set<string>());
 const dismiss=()=>{
  if(!userId.current)return;
  for(const a of alerts)acknowledged.current.add(alertKey(a));
  try{localStorage.setItem(storageKey(userId.current),JSON.stringify([...acknowledged.current]));}catch{}
  pending.current=false;
  setAlerts([]);
 };
 useEffect(()=>{
  const sound=()=>{if(!pending.current||sounded.current||playing.current)return;playing.current=true;void playNotificationToneAsync().then(ok=>{if(ok){sounded.current=true;pending.current=false;}}).catch(()=>{}).finally(()=>{playing.current=false;});};
  const language=()=>setLang(readAppLanguage("de"));language();
  window.addEventListener("pointerdown",sound);window.addEventListener("keydown",sound);window.addEventListener("solstone-language-change",language);
  const controller=new AbortController();
  const check=async()=>{try{const r=await fetch("/api/worker/missing-entries",{cache:"no-store",credentials:"same-origin",signal:controller.signal});if(controller.signal.aborted)return;if(r.status===401){setAlerts([]);sounded.current=false;pending.current=false;userId.current="";acknowledged.current.clear();return;}if(!r.ok)return;const j=await r.json();if(controller.signal.aborted)return;const id=String(j.userId??"");if(!id){setAlerts([]);pending.current=false;return;}if(id!==userId.current){userId.current=id;acknowledged.current=loadAcknowledged(id);sounded.current=false;}const next:Alert[]=(Array.isArray(j.alerts)?j.alerts:[]).filter((a:Alert)=>!acknowledged.current.has(alertKey(a)));setAlerts(next);pending.current=next.length>0&&!sounded.current;if(!next.length)sounded.current=false;else sound();}catch{}};
  const visible=()=>{if(document.visibilityState==="visible"){sounded.current=false;void check();}};
  void check();const timer=window.setInterval(check,60000);
  document.addEventListener("visibilitychange",visible);window.addEventListener("focus",check);
  return()=>{controller.abort();window.clearInterval(timer);window.removeEventListener("pointerdown",sound);window.removeEventListener("keydown",sound);window.removeEventListener("solstone-language-change",language);document.removeEventListener("visibilitychange",visible);window.removeEventListener("focus",check);};
 },[path,retry]);
 if(!alerts.length||path!=="/dashboard")return null;
 const t=labels[lang];
 return <section role="alert" style={{margin:"12px auto",padding:12,width:"min(95%,760px)",border:"2px solid #f97316",borderRadius:10,background:"#23170e",color:"#fff",maxHeight:"45dvh",overflow:"auto"}}>
 <strong>⚠ {t[0]}</strong><p>{t[3]}</p>
 {alerts.map(a=><div key={a.kind+a.date+a.siteId} style={{borderTop:"1px solid #79502e",padding:"7px 0"}}><strong>{a.kind==="hours"?t[1]:t[2]} – {a.date.split("-").reverse().join(".")}</strong><div>{a.site}</div><a style={{color:"#fdba74"}} href={a.siteId===null?"/pregled-sati":"/baustellen/"+a.siteId+(a.kind==="hours"?"/sati?datum="+a.date:"")}>{a.kind==="hours"?t[4]:t[5]}</a></div>)}
 <button type="button" onClick={()=>setRetry(n=>n+1)} style={{padding:6,color:"#fff",background:"#54321c",borderRadius:6}}>{t[6]}</button>
 <button type="button" onClick={dismiss} style={{padding:"8px 22px",marginLeft:8,color:"#fff",background:"#2563eb",borderRadius:6,fontWeight:700}}>OK</button>
 </section>;
}
