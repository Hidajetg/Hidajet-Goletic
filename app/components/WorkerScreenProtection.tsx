"use client";

import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";

type Identity={id:string;name:string;role:"admin"|"worker"};

// A browser cannot block OS screenshots. This is a visible deterrent, not
// a capture detector or an access-control boundary. Use the verified server
// session, never localStorage role claims, to identify employees.
export default function WorkerScreenProtection(){
  const path=usePathname();
  const publicPage=!path||path==="/"||path.startsWith("/login");
  const [identity,setIdentity]=useState<Identity|null>(null);
  const [hidden,setHidden]=useState(false);
  const [stamp,setStamp]=useState("");
  useEffect(()=>{
    if(publicPage){setIdentity(null);setHidden(false);return;}
    let active=true;
    let pending=false;
    const controller=new AbortController();
    const updateTime=()=>setStamp(new Intl.DateTimeFormat("de-AT",{timeZone:"Europe/Vienna",dateStyle:"short",timeStyle:"short"}).format(new Date()));
    async function verify(){
      if(!active||pending)return;
      pending=true;
      try{
        const res=await fetch("/api/auth/login",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        if(!active)return;
        if(res.status===401){setIdentity(null);return;}
        if(!res.ok)return;
        const data=await res.json();
        if(!active)return;
        const u=data?.user;
        setIdentity(data?.authenticated===true&&typeof u?.id==="string"&&typeof u?.name==="string"&&(u.role==="admin"||u.role==="worker")?u:null);
      }catch{/* Preserve the last verified identity on a temporary network failure. */}
      finally{pending=false;}
    }
    const visibility=()=>{
      setHidden(document.visibilityState==="hidden");
      if(document.visibilityState==="visible"){updateTime();void verify();}
    };
    const focus=()=>{updateTime();void verify();};
    visibility();updateTime();void verify();
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("focus",focus);
    window.addEventListener("pageshow",focus);
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")focus();},60000);
    return()=>{active=false;controller.abort();window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);window.removeEventListener("focus",focus);window.removeEventListener("pageshow",focus);};
  },[path,publicPage]);
  if(publicPage||identity?.role!=="worker")return null;
  const name=identity.name.slice(0,70);
  return <>
    <svg aria-hidden="true" focusable="false" className="solstone-worker-watermark" xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="solstone-worker-watermark-pattern" width="270" height="152" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
        <g textAnchor="middle" fill="#ffffff" stroke="#111111" strokeWidth=".65" paintOrder="stroke" fontFamily="Arial,sans-serif" fontWeight="600" fontSize="13">
          <text x="135" y="68">{name} · #{identity.id}</text>
          <text x="135" y="85" fontSize="11">SolStone · {stamp}</text>
        </g>
      </pattern></defs>
      <rect width="100%" height="100%" fill="url(#solstone-worker-watermark-pattern)"/>
    </svg>
    {hidden&&<div aria-hidden="true" className="solstone-worker-privacy-cover">SolStone</div>}
  </>;
}
