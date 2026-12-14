"use client";
import {useState} from "react";
import type {Room,Material,PlanRow} from "../../lib/offer-plan";
export default function OfferMaterialPlan({entryId}:{entryId:string}) {
 const [rows,setRows]=useState<PlanRow[]|null>(null),[rooms,setRooms]=useState<Room[]>([]),[materials,setMaterials]=useState<Material[]>([]);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(""),[locked,setLocked]=useState(false);
 async function run(action:"preview"|"confirm") {
  setBusy(true);setError("");setMessage("");
  try {
   const r=await fetch("/api/admin/offer-material-plan",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({entryId,action,rows:action==="confirm"?rows?.filter(x=>x.included):undefined})});
   const data=await r.json();if(!r.ok)throw Error(data.error||"Greška");
   if(action==="preview"){setRows(data.rows);setRooms(data.rooms);setMaterials(data.materials);setLocked(data.locked);setMessage(data.locked?"Plan je zaključan. Ponuda se ne mijenja.":"Provjeri prostorije, vrste stavki, količine i jedinice. Nepoznate stavke nisu automatski označene.");}
   else{setMessage("Plan potvrđen i dostupan za kontrolu. Stvarna potrošnja i produktivnost nisu promijenjene.");setRows(null);setLocked(true);}
  }catch(e){setError(e instanceof Error?e.message:"Greška");}finally{setBusy(false);}
 }
 function change(i:number,patch:Partial<PlanRow>){setRows(old=>old?.map((row,j)=>j===i?{...row,...patch}:row)||null);}
 const selected=rows?.filter(r=>r.included)||[];
 const valid=selected.length>0&&selected.every(r=>r.kind!=="review"&&r.roomId&&r.name.trim()&&Number.isFinite(r.quantity)&&r.quantity>0&&r.unit.trim());
 const style={maxWidth:"100%",background:"#111",color:"white",padding:6};
 return <div style={{marginTop:12,padding:12,border:"1px solid #555",borderRadius:8}}>
  <button type="button" disabled={busy} onClick={()=>void run("preview")} style={{background:"#1d4ed8",color:"white",padding:"10px 12px",borderRadius:8}}>{busy?"Obrada…":"Pripremi plan materijala i radova"}</button>
  {rows&&<><p>{locked?"Potvrđeni plan iz ponude. Stvarni radovi i potrošnja se vode odvojeno.":"Označi pozicije iz ponude, razdvoji materijal i radove, odaberi prostorije te provjeri količine i jedinice. Radnici će vidjeti potvrđeni plan i usporedbu sa stvarnim unosima."}</p>
   {!locked&&<div style={{display:"flex",gap:7,flexWrap:"wrap",marginBottom:12,alignItems:"center"}}>
    <button type="button" disabled={busy} onClick={()=>setRows(old=>old?.map(r=>({...r,included:true}))||null)} style={{background:"#1d4ed8",color:"white",padding:"7px 10px",borderRadius:7}}>Označi sve</button>
    <button type="button" disabled={busy} onClick={()=>setRows(old=>old?.map(r=>({...r,included:false}))||null)} style={{background:"#334155",color:"white",padding:"7px 10px",borderRadius:7}}>Poništi sve</button>
    <button type="button" disabled={busy||!selected.length} onClick={()=>setRows(old=>old?.map(r=>r.included?{...r,kind:"material" as const}:r)||null)} style={{background:"#065f46",color:"white",padding:"7px 10px",borderRadius:7}}>Odabrano → materijal</button>
    <button type="button" disabled={busy||!selected.length} onClick={()=>setRows(old=>old?.map(r=>r.included?{...r,kind:"work" as const,materialId:null}:r)||null)} style={{background:"#7c3aed",color:"white",padding:"7px 10px",borderRadius:7}}>Odabrano → posao</button>
    <span style={{color:"#cbd5e1",fontSize:13}}>Označeno: {selected.length} / {rows.length}</span>
   </div>}
   <div style={{display:"grid",gap:8}}>{rows.map((r,i)=><div key={i} style={{padding:10,background:"#222",borderRadius:6,display:"grid",gap:7}}>
    {locked?<span>{rooms.find(x=>x.id===r.roomId)?.name} · {r.position} · {r.name} — {r.quantity} {r.unit}</span>:<><label><input type="checkbox" checked={r.included} onChange={e=>change(i,{included:e.target.checked})}/> {r.position} · {r.name} — {r.quantity} {r.unit}</label>
    {r.included&&<><label>Vrsta <select value={r.kind} onChange={e=>change(i,{kind:e.target.value as PlanRow["kind"],materialId:null})} style={style}><option value="review">Provjeriti</option><option value="material">Materijal</option><option value="work">Rad / produktivnost</option></select></label>
    <label>Prostorija <select value={r.roomId??""} onChange={e=>change(i,{roomId:Number(e.target.value)||null})} style={style}><option value="">Odaberi prostoriju</option>{rooms.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    {r.kind==="material"&&<label>Artikl iz baze <select value={r.materialId??""} onChange={e=>change(i,{materialId:Number(e.target.value)||null})} style={style}><option value="">Slobodni planirani materijal</option>{materials.map(x=><option key={x.id} value={x.id}>{x.name} ({x.unit})</option>)}</select></label>}
    <label>Naziv <input value={r.name} onChange={e=>change(i,{name:e.target.value})} style={style}/></label>
    <label>Količina <input type="number" min="0.001" step="any" value={Number.isFinite(r.quantity)?r.quantity:""} onChange={e=>change(i,{quantity:Number(e.target.value)})} style={{...style,width:100}}/> Jedinica <input value={r.unit} onChange={e=>change(i,{unit:e.target.value})} style={{...style,width:75}}/></label></>}</>}
   </div>)}</div>
   {!locked&&<><button type="button" disabled={busy} onClick={()=>setRows(old=>[...(old||[]),{position:"",roomId:null,materialId:null,name:"",quantity:0,unit:"",kind:"review",included:true}])} style={{marginTop:8,background:"#374151",color:"white",padding:"8px 12px",borderRadius:8}}>+ Dodaj planiranu stavku</button>{" "}
   <button type="button" disabled={busy||!valid} onClick={()=>{if(window.confirm("Potvrditi i trajno zaključati plan?"))void run("confirm")}} style={{marginTop:12,background:"#15803d",color:"white",padding:"10px 12px",borderRadius:8,opacity:valid?1:.5}}>Potvrdi plan za gradilište ({selected.length})</button></>}</>}
  {message&&<p role="status" style={{color:"#86efac"}}>{message}</p>}{error&&<p role="alert" style={{color:"#fca5a5"}}>{error}</p>}
 </div>;
}
