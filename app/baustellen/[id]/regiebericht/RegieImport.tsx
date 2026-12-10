"use client";
import {useState} from "react";
export type RegieSource={key:string;kind:"photo"|"material"|"work";roomId:string;roomName:string;date:string;name:string;note:string;worker:string;quantity?:number;unit?:string;materialId?:number|null;url?:string};
const labels:Record<string,string[]>={ba:["Preuzmi iz ove Baustelle","Sve prostorije","Svi datumi","Fotografije","Materijal","Produktivnost","Učitaj","Prenesi odabrano","Nema unosa.","Učitavanje nije uspjelo.","Već dodano","Samo odabrani unosi; originali ostaju nepromijenjeni."],de:["Aus dieser Baustelle übernehmen","Alle Räume","Alle Daten","Fotos","Material","Leistung","Laden","Auswahl übernehmen","Keine Einträge.","Laden fehlgeschlagen.","Bereits hinzugefügt","Nur ausgewählte Einträge; Originale bleiben unverändert."],cz:["Převzít z této stavby","Všechny místnosti","Všechna data","Fotografie","Materiál","Výkony","Načíst","Převzít výběr","Žádné záznamy.","Načtení se nezdařilo.","Již přidáno","Pouze vybrané záznamy; originály zůstanou beze změny."],uz:["Obyektdan olish","Barcha xonalar","Barcha sanalar","Rasmlar","Material","Bajarilgan ishlar","Yuklash","Tanlanganlarni olish","Yozuvlar yo‘q.","Yuklashda xato.","Qo‘shilgan","Faqat tanlangan yozuvlar; asl ma’lumot o‘zgarmaydi."],en:["Import from this site","All rooms","All dates","Photos","Materials","Productivity","Load","Import selected","No entries.","Could not load.","Already added","Only selected entries; original records stay unchanged."]};
export default function RegieImport({siteId,lang,used,onImport}:{siteId:string;lang:string;used:string[];onImport:(rows:RegieSource[])=>Promise<void>}){
 const [open,setOpen]=useState(false),[rows,setRows]=useState<RegieSource[]>([]),[rooms,setRooms]=useState<{id:string;name:string}[]>([]),[kind,setKind]=useState<RegieSource["kind"]>("photo"),[room,setRoom]=useState(""),[date,setDate]=useState(""),[selected,setSelected]=useState<string[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const t=labels[lang]||labels.en;
 const style={background:"#222",color:"white",border:"1px solid #444",borderRadius:8,padding:10};
 async function load(){setBusy(true);setError("");try{const r=await fetch("/api/admin/regie-import?siteId="+encodeURIComponent(siteId),{cache:"no-store"});if(!r.ok)throw Error();const x=await r.json();setRows(x.rows||[]);setRooms(x.rooms||[]);setOpen(true)}catch{setError(t[9]);setOpen(true)}finally{setBusy(false)}}
 const shown=rows.filter(x=>x.kind===kind&&(!room||x.roomId===room)&&(!date||x.date===date));
 const picked=rows.filter(x=>selected.includes(x.key)&&!used.includes(x.key));
 return <section className="no-print" style={{background:"#121c2c",border:"1px solid #2563eb",padding:14,borderRadius:12,marginBottom:14}}>
  <button type="button" disabled={busy} onClick={()=>open?setOpen(false):void load()} style={{...style,background:"#1d4ed8",fontWeight:700}}>{t[0]} {open?"−":"+"}</button>
  {open&&<><p style={{fontSize:13,color:"#a5c7f7"}}>{t[11]}</p><div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
   {(["photo","material","work"] as const).map((k,i)=><button type="button" key={k} onClick={()=>setKind(k)} style={{...style,background:kind===k?"#1d4ed8":"#222"}}>{t[3+i]}</button>)}
   <select value={room} onChange={e=>setRoom(e.target.value)} style={style}><option value="">{t[1]}</option>{rooms.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
   <select value={date} onChange={e=>setDate(e.target.value)} style={style}><option value="">{t[2]}</option>{[...new Set(rows.map(r=>r.date).filter(Boolean))].sort().reverse().map(d=><option key={d}>{d}</option>)}</select>
   <button type="button" disabled={busy} onClick={()=>void load()} style={style}>{t[6]}</button>
  </div><div style={{maxHeight:420,overflowY:"auto",display:"grid",gap:6,margin:"10px 0"}}>
   {!shown.length&&<p>{t[8]}</p>}
   {shown.map(r=><label key={r.key} style={{display:"flex",gap:10,alignItems:"center",padding:8,background:"#202020",borderRadius:8,opacity:used.includes(r.key)?.5:1}}>
    <input type="checkbox" disabled={busy||used.includes(r.key)} checked={used.includes(r.key)||selected.includes(r.key)} onChange={e=>setSelected(old=>e.target.checked?[...old,r.key]:old.filter(x=>x!==r.key))}/>
    {r.kind==="photo"&&r.url&&<img src={r.url} alt={r.name} loading="lazy" style={{width:96,height:70,objectFit:"cover",borderRadius:5}}/>}
    <span><strong>{r.name} {r.quantity!=null?" · "+r.quantity+" "+(r.unit||""):""}</strong><br/><small>{[r.roomName,r.date,r.worker,r.note,used.includes(r.key)?t[10]:""].filter(Boolean).join(" · ")}</small></span>
   </label>)}
  </div><button type="button" disabled={busy||!picked.length} style={{...style,background:"#15803d"}} onClick={async()=>{setBusy(true);setError("");try{await onImport(picked);setSelected([])}catch(e){setError(e instanceof Error?e.message:t[9])}finally{setBusy(false)}}}>{t[7]} ({picked.length})</button></>}
  {error&&<p role="alert" style={{color:"#fca5a5"}}>{error}</p>}
 </section>
}
