"use client";
import {useActionState} from "react";
export default function EconomyAI({action,bs=false}:{bs?:boolean;action:(previous:string,form:FormData)=>Promise<string>}){
 const [answer,submit,pending]=useActionState(action,"");
 return <section style={{background:"#151515",border:"1px solid #333",borderRadius:10,padding:16,marginTop:16}}>
 <h2 style={{fontSize:18,margin:"0 0 10px"}}>{bs?"AI – Ekonomija":"KI – Wirtschaft"}</h2>
 <p style={{color:"#aaa"}}>{bs?"Analiza evidentiranih iznosa i nedostajućih podataka samo na zahtjev. Sažeti finansijski podaci šalju se OpenAI API-ju. AI ne mijenja podatke. Mogu nastati API troškovi.":"Nur auf Anfrage: Analyse der erfassten Summen und fehlenden Angaben. Dabei werden zusammengefasste Finanzdaten an die OpenAI-API übermittelt. Die KI verändert keine Daten. API-Kosten können anfallen."}</p>
 <form action={submit}><textarea name="question" maxLength={1000} placeholder={bs?"Koji podaci nedostaju u kalkulaciji?":"Welche Angaben fehlen in der Kalkulation?"} required style={{width:"100%",background:"#080808",color:"#fff",border:"1px solid #555",padding:10,borderRadius:6,minHeight:65,boxSizing:"border-box"}}/><button disabled={pending} style={{background:"#0f766e",color:"white",padding:"10px 18px",border:0,borderRadius:6,marginTop:8}}>{pending?(bs?"Analiza...":"Analyse..."):(bs?"Pitaj AI":"KI fragen")}</button></form>
 {answer&&<div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",marginTop:12,lineHeight:1.55}}>{answer}</div>}
 </section>;
}
