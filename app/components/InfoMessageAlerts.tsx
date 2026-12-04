"use client";
import {useEffect,useState} from "react";
import {infoMessageText} from "../lib/admin-hours-alert-text";
import {usePathname} from "next/navigation";
import {readAppLanguage,type AppLanguage} from "../lib/language";
import {unlockNotificationAudio,playNotificationTone} from "../lib/notification-audio";
type Message={id:number|string;message:string;sender_name:string;created_at:string|null};
const labels:Record<AppLanguage,{title:string;open:string;close:string}>={
  de:{title:"Neue Info-Nachricht",open:"Öffnen",close:"Schließen"},
  ba:{title:"Nova Info poruka",open:"Otvori",close:"Zatvori"},
  en:{title:"New Info message",open:"Open",close:"Close"},
  uz:{title:"Yangi xabar",open:"Ochish",close:"Yopish"},
  cz:{title:"Nová zpráva Info",open:"Otevřít",close:"Zavřít"}
};
export default function InfoMessageAlerts(){
  const path=usePathname();
  const loggedOut=!path||path==="/"||path.startsWith("/login");
  const [notices,setNotices]=useState<Message[]>([]);
  const [lang,setLang]=useState<AppLanguage>("de");
  useEffect(()=>{
    if(loggedOut){setNotices([]);return;}
    let active=true,busy=false,userId="",initialized=false;
    const seen=new Set<string>();
    let previousIds="";
    const unlock=()=>unlockNotificationAudio();
    let timer:ReturnType<typeof setTimeout>|undefined;
    const poll=async()=>{
      if(!active||busy||document.visibilityState!=="visible")return;
      busy=true;
      try{
        const r=await fetch("/api/info-messages",{cache:"no-store",credentials:"include"});
        if(!active)return;
        if(r.status===401){userId="";seen.clear();initialized=false;setNotices([]);return;}
        if(!r.ok)return;
        const data=await r.json();
        if(!active||!data.userId)return;
        if(userId!==data.userId){userId=data.userId;seen.clear();initialized=false;setNotices([]);}
        const messages:Message[]=Array.isArray(data.messages)?data.messages:[];
        const arrived=initialized?messages.filter(m=>!seen.has(String(m.id))):[];
        const ids=messages.map(m=>String(m.id)).sort().join(",");
        if(initialized&&ids!==previousIds)window.dispatchEvent(new Event("solstone-info-changed"));
        previousIds=ids;
        // Keep seen IDs for this session; old messages are never replayed on startup.
        for(const m of messages)seen.add(String(m.id));
        initialized=true;
        if(arrived.length){
          setLang(readAppLanguage("de"));
          setNotices(arrived.slice(0,3));
          playNotificationTone();
          window.dispatchEvent(new Event("solstone-info-changed"));
          if(timer)clearTimeout(timer);
          timer=setTimeout(()=>{if(active)setNotices([]);},15000);
        }
      }catch{}finally{busy=false;}
    };
    document.addEventListener("pointerdown",unlock,{passive:true});
    document.addEventListener("keydown",unlock);
    document.addEventListener("visibilitychange",poll);
    window.addEventListener("solstone-info-sent",poll);
    void poll();
    const interval=setInterval(poll,3000);
    return()=>{active=false;clearInterval(interval);if(timer)clearTimeout(timer);document.removeEventListener("pointerdown",unlock);document.removeEventListener("keydown",unlock);document.removeEventListener("visibilitychange",poll);window.removeEventListener("solstone-info-sent",poll);};
  },[loggedOut]);
  if(loggedOut||!notices.length)return null;
  const t=labels[lang];
  return <aside role="status" aria-live="polite" className="no-print" style={{position:"fixed",zIndex:2147483001,top:"max(12px, env(safe-area-inset-top))",left:"50%",transform:"translateX(-50%)",width:"min(92vw, 430px)",background:"#202020",color:"#fff",border:"1px solid #f97316",borderRadius:14,boxShadow:"0 6px 25px #0006",padding:14,display:"grid",gap:8}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><strong>🔔 {t.title}</strong><button type="button" aria-label={t.close} onClick={()=>setNotices([])} style={{color:"white",fontSize:20,padding:"0 8px"}}>×</button></div>
    {notices.map(m=><div key={m.id} style={{overflowWrap:"anywhere"}}><strong>{m.sender_name}</strong><div style={{whiteSpace:"pre-wrap",maxHeight:100,overflow:"auto"}}>{infoMessageText(m,lang)}</div></div>)}
    <a href="/info" onClick={()=>setNotices([])} style={{color:"#ffad72",fontWeight:600}}>{t.open} →</a>
  </aside>;
}
