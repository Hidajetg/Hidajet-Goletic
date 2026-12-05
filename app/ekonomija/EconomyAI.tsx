"use client";
import {useActionState} from "react";
export default function EconomyAI({action}:{action:(previous:string,form:FormData)=>Promise<string>}){
 const [answer,submit,pending]=useActionState(action,"");
 return <section style={{background:"#151515",border:"1px solid #333",borderRadius:10,padding:16,marginTop:16}}>
 <h2 style={{fontSize:18,margin:"0 0 10px"}}>AI – Ekonomija</h2>
 <p style={{color:"#aaa"}}>Analiza prikazanih iznosa i nedostajućih podataka. Slanjem se zbirni finansijski podaci šalju OpenAI API-ju. AI ne mijenja bazu. Poziv se naplaćuje prema API potrošnji.</p>
 <form action={submit}><textarea name="question" maxLength={1000} placeholder="Šta nedostaje u kalkulaciji? Gdje su troškovi previsoki?" required style={{width:"100%",background:"#080808",color:"#fff",border:"1px solid #555",padding:10,borderRadius:6,minHeight:65,boxSizing:"border-box"}}/><button disabled={pending} style={{background:"#0f766e",color:"white",padding:"10px 18px",border:0,borderRadius:6,marginTop:8}}>{pending?"Analiza...":"Pitaj AI"}</button></form>
 {answer&&<div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",marginTop:12,lineHeight:1.55}}>{answer}</div>}
 </section>;
}
