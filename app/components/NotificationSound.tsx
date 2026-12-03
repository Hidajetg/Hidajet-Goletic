"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {unlockNotificationAudio,playNotificationTone} from "../lib/notification-audio";
export default function NotificationSound(){
  const path=usePathname();
  const loggedOut=!path||path==="/"||path.startsWith("/login");
  useEffect(()=>{
    if(loggedOut)return;
    let active=true,busy=false,userId="",initialized=false;
    const seen=new Set<string>();
    const unlock=()=>unlockNotificationAudio();
    const poll=async()=>{
      if(!active||busy||document.visibilityState!=="visible")return;
      busy=true;
      try{
        const r=await fetch("/api/notification-events",{credentials:"include",cache:"no-store"});
        if(!active||!r.ok)return;
        const data=await r.json();
        if(!active)return;
        if(userId!==data.userId){seen.clear();initialized=false;userId=data.userId;}
        const events:Array<{id:string}>=Array.isArray(data.events)?data.events:[];
        if(initialized&&events.some(e=>!seen.has(e.id))&&localStorage.getItem("solstone_chat_sound")!=="false")playNotificationTone();
        for(const e of events)seen.add(e.id);
        if(seen.size>2000){seen.clear();for(const e of events)seen.add(e.id);}
        initialized=true;
      }catch{}finally{busy=false;}
    };
    document.addEventListener("pointerdown",unlock,{passive:true});
    document.addEventListener("visibilitychange",poll);
    void poll();
    const interval=setInterval(poll,10000);
    return()=>{active=false;clearInterval(interval);document.removeEventListener("visibilitychange",poll);document.removeEventListener("pointerdown",unlock);};
  },[loggedOut]);
  return null;
}
