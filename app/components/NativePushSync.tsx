"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
import {nativePushBridge,nativePushOptedIn,syncNativePush,clearNativePushBinding} from "../lib/native-push-client";

// Keep device registration running silently. Permission controls remain in chat settings.
export default function NativePushSync(){
  const path=usePathname();
  const loggedOut=!path||path==="/"||path.startsWith("/login");
  useEffect(()=>{
    if(loggedOut){void clearNativePushBinding().catch(()=>{});return;}
    let active=true;
    const refresh=async()=>{
      if(!active||document.visibilityState!=="visible"||!nativePushOptedIn())return;
      const native=nativePushBridge();
      if(!native)return;
      try{if((await native.status()).configured&&active)await syncNativePush();}
      catch{/* Explicit activation and diagnostics are in chat settings. */}
    };
    void refresh();
    document.addEventListener("visibilitychange",refresh);
    const interval=setInterval(refresh,5*60*1000);
    return()=>{active=false;document.removeEventListener("visibilitychange",refresh);clearInterval(interval);};
  },[loggedOut,path]);
  return null;
}
