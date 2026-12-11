"use client";
export default function EconomyLanguage({bs}:{bs:boolean}){
 return <div style={{display:"flex",justifyContent:"flex-end",gap:8}}>{["bs","de"].map(lang=><button type="button" key={lang} aria-pressed={bs===(lang==="bs")} onClick={()=>{document.cookie="economy_lang="+lang+"; path=/; max-age=31536000; SameSite=Lax";window.location.reload();}} style={{padding:"8px 14px",border:"1px solid #555",borderRadius:6,color:"#fff",background:bs===(lang==="bs")?"#d97706":"#222"}}>{lang==="bs"?"Bosanski":"Deutsch"}</button>)}</div>;
}