"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import NotesWorkspace from "../components/NotesWorkspace";
const titles:Record<string,string>={ba:"Moje napomene",de:"Meine Notizen",en:"My notes",cz:"Moje poznámky",uz:"Mening eslatmalarim"};
const back:Record<string,string>={ba:"← Nazad na početni ekran",de:"← Zurück zum Dashboard",en:"← Back to dashboard",cz:"← Zpět na hlavní stránku",uz:"← Bosh sahifaga qaytish"};
export default function PrivateNotesPage(){
 const [lang,setLang]=useState("ba");
 useEffect(()=>{const l=localStorage.getItem("lang")||"ba";setLang(titles[l]?l:"ba")},[]);
 return <main style={{background:"#070b13",color:"#f8fafc",minHeight:"100vh",padding:"clamp(12px,3vw,24px)",paddingBottom:"max(56px,env(safe-area-inset-bottom))"}}>
  <div style={{maxWidth:1000,margin:"0 auto"}}>
   <Link href="/dashboard" style={{color:"#93c5fd",textDecoration:"none",fontSize:14,fontWeight:600}}>{back[lang]}</Link>
   <h1 style={{fontSize:"clamp(26px,5vw,36px)",margin:"24px 0 18px",color:"#f97316"}}>📝 {titles[lang]}</h1>
   <NotesWorkspace/>
  </div>
 </main>;
}
