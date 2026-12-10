"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";

// Recheck an open worker session when returning to the app or navigating.
// The server independently validates the binding on protected requests.
export default function WorkerDeviceSessionGuard(){
  const path=usePathname();
  useEffect(()=>{
    if(!path||path==="/"||path.startsWith("/login"))return;
    let active=true;
    let pending=false;
    const controller=new AbortController();
    async function check(){
      if(!active||pending||document.visibilityState==="hidden")return;
      // Local storage is used only to decide whether to recheck, never to authorize.
      if(localStorage.getItem("worker_role")!=="worker")return;
      pending=true;
      try{
        const res=await fetch("/api/auth/login",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        if(active&&(res.status===401||res.status===403)){
          window.location.replace("/login");
        }
      }catch{/* Temporary loss of connectivity must not erase a worker's draft. */}
      finally{pending=false;}
    }
    const timer=window.setInterval(check,60000);
    window.addEventListener("focus",check);
    document.addEventListener("visibilitychange",check);
    void check();
    return()=>{active=false;controller.abort();window.clearInterval(timer);window.removeEventListener("focus",check);document.removeEventListener("visibilitychange",check);};
  },[path]);
  return null;
}
