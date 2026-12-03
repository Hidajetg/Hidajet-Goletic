"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { unlockNotificationAudio, playNotificationTone } from "../lib/notification-audio";
import { readAppLanguage, type AppLanguage } from "../lib/language";

type RoomSignal = {
  id: string; label?: string; lastMessageId: string | null;
  lastSender: string | null; lastSenderId?: string; lastPreview?: string;
  lastAt?: string | null; unread: number;
};
const labels: Record<AppLanguage, {title:string; open:string; close:string; attachment:string}> = {
  de:{title:"Neue Nachricht",open:"Öffnen",close:"Schließen",attachment:"Anhang"},
  ba:{title:"Nova poruka",open:"Otvori",close:"Zatvori",attachment:"Prilog"},
  uz:{title:"Yangi xabar",open:"Ochish",close:"Yopish",attachment:"Fayl"},
  cz:{title:"Nová zpráva",open:"Otevřít",close:"Zavřít",attachment:"Příloha"},
  en:{title:"New message",open:"Open",close:"Close",attachment:"Attachment"},
};

export default function TeamChatAlerts() {
  const path = usePathname();
  const loggedOut = !path || path === "/" || path.startsWith("/login");
  const [notice,setNotice] = useState<RoomSignal|null>(null);
  const [lang,setLang] = useState<AppLanguage>("de");
  const previous = useRef(new Map<string,string>());
  const userId = useRef("");
  const initialized = useRef(false);

  useEffect(() => {
    if (loggedOut) {
      previous.current.clear(); initialized.current=false; userId.current="";
      setNotice(null); return;
    }
    let active=true, busy=false;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const unlock=()=>unlockNotificationAudio();
    document.addEventListener("pointerdown",unlock,{passive:true});
    document.addEventListener("keydown",unlock);
    const poll=async()=>{
      if (!active||busy||document.visibilityState!=="visible") return;
      busy=true;
      try {
        const result=await fetch("/api/team-chat",{credentials:"include",cache:"no-store"});
        if(!active)return;
        if(result.status===401){previous.current.clear();initialized.current=false;userId.current="";setNotice(null);return;}
        if(!result.ok)return;
        const payload=await result.json();
        if(!active)return;
        const id=String(payload.user?.id??"");
        if(!id)return;
        if(userId.current!==id){previous.current.clear();initialized.current=false;userId.current=id;setNotice(null);}
        const rooms:RoomSignal[]=Array.isArray(payload.rooms)?payload.rooms:[];
        const arrived=rooms.filter(room=>initialized.current&&room.lastMessageId&&
          previous.current.get(room.id)!==room.lastMessageId&&
          room.lastSenderId&&room.lastSenderId!==id&&
          (previous.current.has(room.id)||room.unread>0));
        previous.current=new Map(rooms.map(room=>[room.id,room.lastMessageId??""]));
        initialized.current=true;
        window.dispatchEvent(new CustomEvent("solstone-chat-unread",{detail:Number(payload.unread)||0}));
        if(arrived.length){
          // An already-open chat may mark a message read before this poll.
          // Compare message IDs, not unread counts or the worker's schedule.
          setLang(readAppLanguage("de"));
          setNotice(arrived[0]);
          playNotificationTone();
          for(const room of arrived)window.dispatchEvent(new CustomEvent("solstone-chat-message",{detail:room.id}));
          if(hideTimer)clearTimeout(hideTimer);
          hideTimer=setTimeout(()=>{if(active)setNotice(null);},12000);
        }
      }catch{}finally{busy=false;}
    };
    document.addEventListener("visibilitychange",poll);
    void poll();
    const interval=setInterval(poll,4000);
    return()=>{active=false;clearInterval(interval);if(hideTimer)clearTimeout(hideTimer);
      document.removeEventListener("visibilitychange",poll);document.removeEventListener("pointerdown",unlock);
      document.removeEventListener("keydown",unlock);};
  },[loggedOut]);

  if(loggedOut||!notice)return null;
  const t=labels[lang];
  return <aside role="status" aria-live="polite" className="no-print" style={{position:"fixed",zIndex:2147483000,top:"max(12px, env(safe-area-inset-top))",left:"50%",transform:"translateX(-50%)",width:"min(92vw, 430px)",background:"#202020",color:"#fff",border:"1px solid #f97316",borderRadius:14,boxShadow:"0 6px 25px #0006",padding:14,display:"grid",gap:6}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
      <strong>🔔 {t.title}</strong>
      <button type="button" aria-label={t.close} onClick={()=>setNotice(null)} style={{color:"white",fontSize:20,padding:"0 8px"}}>×</button>
    </div>
    <div style={{fontWeight:600,overflowWrap:"anywhere"}}>{notice.lastSender??"Solstone"} · {notice.label??"Team Chat"}</div>
    {notice.lastPreview&&<div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:90,overflow:"auto"}}>{notice.lastPreview==="📎"?"📎 "+t.attachment:notice.lastPreview}</div>}
    <a href={"/team-chat?roomId="+encodeURIComponent(notice.id)} onClick={()=>setNotice(null)} style={{color:"#ffad72",fontWeight:600}}>{t.open} →</a>
  </aside>;
}
