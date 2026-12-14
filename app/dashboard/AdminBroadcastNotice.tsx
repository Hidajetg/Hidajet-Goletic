"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import type {AppLanguage} from "../lib/language";
const labels:Record<AppLanguage,{new:string;open:string}>={
 ba:{new:"Nova napomena od administratora",open:"Otvori napomenu"},
 de:{new:"Neue Mitteilung der Administration",open:"Mitteilung öffnen"},
 en:{new:"New administrator note",open:"Open note"},
 cz:{new:"Nová zpráva administrátora",open:"Otevřít zprávu"},
 uz:{new:"Administratordan yangi eslatma",open:"Eslatmani ochish"}
};
export default function AdminBroadcastNotice({lang}:{lang:AppLanguage}){
 const [notes,setNotes]=useState<Array<{id:number;title:string;read_at:string|null}>>([]);
 useEffect(()=>{
  let alive=true;
  const refresh=async()=>{
   try{
    if(document.visibilityState!=="visible")return;
    const r=await fetch("/api/notes?scope=all&lang="+encodeURIComponent(lang),{
     credentials:"same-origin",cache:"no-store"
    });
    if(!r.ok)return;
    const data=await r.json();
    if(alive)setNotes((data.notes||[]).filter((n:any)=>!n.read_at).slice(0,20));
   }catch{}
  };
  void refresh();
  window.addEventListener("focus",refresh);
  const timer=window.setInterval(refresh,60000);
  return()=>{alive=false;window.removeEventListener("focus",refresh);window.clearInterval(timer)};
 },[lang]);
 if(!notes.length)return null;
 const l=labels[lang]||labels.de;
 return <Link href="/private-notes?view=all" style={{
  display:"block",margin:"8px 0 16px",padding:"13px 15px",background:"#14243f",
  border:"1px solid #3b82f6",borderRadius:12,color:"#f8fafc",textDecoration:"none"
 }}>
  <strong style={{display:"block",fontSize:15}}>🔔 {l.new} {notes.length>1?"("+notes.length+")":""}</strong>
  <span style={{display:"block",color:"#cbd5e1",fontSize:13,margin:"5px 0 8px",overflowWrap:"anywhere"}}>{notes[0].title}</span>
  <span style={{fontWeight:600,fontSize:13,color:"#93c5fd"}}>{l.open} ›</span>
 </Link>;
}
