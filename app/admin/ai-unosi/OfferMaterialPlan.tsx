"use client";
import {useEffect,useMemo,useState} from "react";
import type {CSSProperties} from "react";
import Link from "next/link";
import type {Room,Material,PlanRow} from "../../lib/offer-plan";

type Props={entryId:string;siteId?:number;autoLoad?:boolean};
const field:CSSProperties={width:"100%",boxSizing:"border-box",background:"#111827",color:"#f8fafc",border:"1px solid #475569",borderRadius:8,padding:"9px 10px",fontSize:14};
const action:CSSProperties={background:"#1d4ed8",border:"1px solid #3b82f6",borderRadius:8,color:"white",padding:"9px 12px",cursor:"pointer",fontWeight:600};

export default function OfferMaterialPlan({entryId,siteId,autoLoad=false}:Props){
 const [rows,setRows]=useState<PlanRow[]|null>(null);
 const [rooms,setRooms]=useState<Room[]>([]);
 const [materials,setMaterials]=useState<Material[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState(""),[error,setError]=useState("");
 const [locked,setLocked]=useState(false),[lockedByOther,setLockedByOther]=useState(false);
 const [filter,setFilter]=useState<"all"|"unassigned"|"material"|"work">("all");
 const [search,setSearch]=useState("");
 const [bulkRoom,setBulkRoom]=useState("");
 const [done,setDone]=useState(false);

 async function run(actionType:"preview"|"confirm"){
  setBusy(true);setError("");setMessage("");
  try{
   const response=await fetch("/api/admin/offer-material-plan",{
    method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({entryId,action:actionType,rows:actionType==="confirm"?rows?.filter(r=>r.included):undefined})
   });
   const result=await response.json();
   if(!response.ok)throw Error(result.error||"Greška u obradi ponude.");
   if(actionType==="preview"){
    setRows(result.rows||[]);
    setRooms(result.rooms||[]);
    setMaterials(result.materials||[]);
    setLocked(Boolean(result.locked));
    setLockedByOther(Boolean(result.lockedByAnotherOffer));
    setDone(false);
    setMessage(result.lockedByAnotherOffer?
     "Za ovo gradilište već postoji zaključan plan iz druge ponude. Novi plan nije moguće potvrditi dok se to ne riješi.":
     result.locked?"Plan je već potvrđen. Prikazane su odobrene stavke.":
     "Označi pozicije, odredi materijal ili rad te za svaku odaberi prostoriju. Ništa još nije objavljeno radnicima.");
   }else{
    setDone(true);setLocked(true);
    setRows(null);
    setMessage("Kontrolni plan je potvrđen. Radnici vide planske količine u odgovarajućim prostorijama.");
   }
  }catch(e){setError(e instanceof Error?e.message:"Greška");}
  finally{setBusy(false);}
 }
 useEffect(()=>{if(autoLoad)void run("preview");},[entryId,autoLoad]);

 const selected=useMemo(()=>rows?.filter(r=>r.included)||[],[rows]);
 const incomplete=selected.filter(r=>r.kind==="review"||!r.roomId||!r.name.trim()||!r.unit.trim()||!(r.quantity>0));
 const summaries=useMemo(()=>{
  const bySource=new Map<string,{sum:number;original:number;unit:string;position:string;count:number}>();
  for(const row of selected){
   if(row.sourceKey==null||!Number.isFinite(row.sourceQuantity))continue;
   const group=bySource.get(row.sourceKey)||{sum:0,original:Number(row.sourceQuantity),unit:row.unit,position:row.position,count:0};
   group.sum+=Number(row.quantity)||0;group.count++;bySource.set(row.sourceKey,group);
  }
  return [...bySource.values()].filter(r=>r.sum>r.original+0.001);
 },[selected]);
 const valid=selected.length>0&&incomplete.length===0&&summaries.length===0&&selected.length<=300;
 const displayed=useMemo(()=>!rows?[]:rows.map((row,i)=>({row,i})).filter(({row})=>{
  const q=search.toLocaleLowerCase("de-AT").trim();
  if(q&&!([row.position,row.name,rooms.find(r=>r.id===row.roomId)?.name||""].join(" ").toLocaleLowerCase("de-AT").includes(q)))return false;
  if(filter==="unassigned")return row.kind==="review"||!row.roomId;
  if(filter==="material"||filter==="work")return row.kind===filter;
  return true;
 }),[rows,search,filter,rooms]);
 const patch=(i:number,fields:Partial<PlanRow>)=>setRows(old=>old?.map((row,j)=>j===i?{...row,...fields}:row)||null);
 const setAll=(on:boolean)=>setRows(old=>old?.map(r=>({...r,included:on}))||null);
 const changeSelected=(fields:Partial<PlanRow>)=>setRows(old=>old?.map(row=>row.included?{...row,...fields}:row)||null);
 const split=(i:number)=>setRows(old=>{
  if(!old||old.length>=300)return old;
  const row=old[i];if(!row)return old;
  const newRow:PlanRow={...row,roomId:null,quantity:0,included:true};
  return [...old.slice(0,i+1),newRow,...old.slice(i+1)];
 });
 const addManual=()=>setRows(old=>!old||old.length>=300?old:[...old,{
  position:"",roomId:null,materialId:null,name:"",quantity:0,unit:"",kind:"review",included:true
 }]);
 const confirm=()=>{if(!valid||busy)return;
  if(window.confirm("Potvrditi raspored pozicija i učiniti planske količine dostupnim radnicima?\nStvarni unosi neće biti promijenjeni."))void run("confirm");
 };
 return <section style={{padding:14,background:"#0b1220",border:"1px solid #334155",borderRadius:14,color:"#e2e8f0",marginTop:12}}>
  {!autoLoad&&<button type="button" disabled={busy} onClick={()=>void run("preview")} style={action}>
   {busy?"Učitavanje…":"Otvori pozicije iz ponude"}
  </button>}
  {busy&&<p role="status" style={{color:"#93c5fd"}}>Obrađujem pozicije…</p>}
  {message&&<p role="status" style={{color:"#86efac"}}>{message}</p>}
  {error&&<p role="alert" style={{color:"#fca5a5"}}>{error}</p>}
  {done&&siteId&&<Link href={`/baustellen/${siteId}/prostorije`} style={{...action,display:"inline-block",textDecoration:"none"}}>Otvori prostorije gradilišta</Link>}
  {rows&&<>
   <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap",paddingBottom:12,borderBottom:"1px solid #334155"}}>
    <div><h2 style={{fontSize:20,color:"#f8fafc",margin:0}}>Raspored pozicija po prostorijama</h2>
      <p style={{margin:"6px 0 0",fontSize:13,color:"#94a3b8"}}>Pozicija: {rows.length} · Odabrano: {selected.length} · Nedovršeno: {incomplete.length}</p>
    </div>
    {!locked&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
     <button type="button" disabled={busy} onClick={()=>setAll(true)} style={action}>Označi sve</button>
     <button type="button" disabled={busy} onClick={()=>setAll(false)} style={{...action,background:"#334155",borderColor:"#64748b"}}>Poništi oznake</button>
    </div>}
   </div>
   {!locked&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(210px,1fr))",gap:10,margin:"14px 0"}}>
    <label style={{fontSize:13}}>Pronađi poziciju<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Broj ili naziv pozicije…" style={{...field,marginTop:5}}/></label>
    <label style={{fontSize:13}}>Prikaz<select value={filter} onChange={e=>setFilter(e.target.value as typeof filter)} style={{...field,marginTop:5}}>
      <option value="all">Sve pozicije</option><option value="unassigned">Bez prostorije ili vrste</option>
      <option value="material">Materijal</option><option value="work">Radovi</option>
    </select></label>
    <label style={{fontSize:13}}>Prostorija za označene pozicije<select value={bulkRoom} onChange={e=>setBulkRoom(e.target.value)} style={{...field,marginTop:5}}>
     <option value="">Odaberi prostoriju</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}
    </select></label>
   </div>}
   {!locked&&<div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:15}}>
    <button type="button" disabled={!selected.length||!bulkRoom} onClick={()=>changeSelected({roomId:Number(bulkRoom)})} style={{...action,background:"#075985"}}>Dodijeli prostoriju označenima</button>
    <button type="button" disabled={!selected.length} onClick={()=>changeSelected({kind:"material"})} style={{...action,background:"#065f46"}}>Označene → materijal</button>
    <button type="button" disabled={!selected.length} onClick={()=>changeSelected({kind:"work",materialId:null})} style={{...action,background:"#6d28d9"}}>Označene → rad</button>
   </div>}
   {lockedByOther&&<p style={{color:"#fbbf24"}}>Ovaj plan pripada drugoj ponudi i prikazan je samo za informaciju.</p>}
   {displayed.length===0&&<p style={{color:"#94a3b8"}}>Nema pozicija u odabranom prikazu. Probaj drugi filter.</p>}
   <div style={{display:"grid",gap:9}}>{displayed.map(({row,i})=><article key={i} style={{border:`1px solid ${row.included&&(!row.roomId||row.kind==="review")?"#b45309":"#334155"}`,background:row.included?"#142033":"#101826",borderRadius:10,padding:12,opacity:row.included?1:.7}}>
    <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
     {!locked&&<input type="checkbox" checked={row.included} onChange={e=>patch(i,{included:e.target.checked})} aria-label={`Odaberi poziciju ${row.position||i+1}`} style={{width:20,height:20,marginTop:2,accentColor:"#3b82f6"}}/>}
     <div style={{flex:1,minWidth:0}}>
      <div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
       <span style={{fontSize:12,color:"#93c5fd",fontWeight:700}}>Pozicija {row.position||i+1}</span>
       <span style={{fontSize:11,color:row.kind==="material"?"#86efac":row.kind==="work"?"#c4b5fd":"#fbbf24"}}>{row.kind==="material"?"Materijal":row.kind==="work"?"Rad":"Za provjeru"}</span>
      </div>
      <div style={{fontWeight:600,marginTop:4,overflowWrap:"anywhere"}}>{row.name||"Nova pozicija"}</div>
      {row.sourceQuantity!==undefined&&<small style={{color:"#94a3b8"}}>Količina iz ponude: {row.sourceQuantity} {row.unit}</small>}
     </div>
    </div>
    {(row.included||locked)&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,marginTop:12}}>
     <label style={{fontSize:12}}>Vrsta<select disabled={locked} value={row.kind} onChange={e=>patch(i,{kind:e.target.value as PlanRow["kind"],materialId:null,included:true})} style={{...field,marginTop:4}}>
      <option value="review">Odredi vrstu</option><option value="material">Materijal</option><option value="work">Rad / produktivnost</option>
     </select></label>
     <label style={{fontSize:12}}>Prostorija<select disabled={locked} value={row.roomId||""} onChange={e=>patch(i,{roomId:Number(e.target.value)||null,included:true})} style={{...field,marginTop:4}}>
      <option value="">Odaberi prostoriju</option>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}
     </select></label>
     <label style={{fontSize:12}}>Količina<input disabled={locked} type="number" step="any" min="0.001" value={Number.isFinite(row.quantity)?row.quantity:""} onChange={e=>patch(i,{quantity:Number(e.target.value)})} style={{...field,marginTop:4}}/></label>
     <label style={{fontSize:12}}>Jedinica<input disabled={locked} value={row.unit} onChange={e=>patch(i,{unit:e.target.value})} style={{...field,marginTop:4}}/></label>
     {row.kind==="material"&&<label style={{fontSize:12}}>Materijal iz kataloga<select disabled={locked} value={row.materialId||""} onChange={e=>patch(i,{materialId:Number(e.target.value)||null})} style={{...field,marginTop:4}}>
      <option value="">Slobodni materijal</option>{materials.map(mat=><option value={mat.id} key={mat.id}>{mat.name} ({mat.unit})</option>)}
     </select></label>}
     <label style={{fontSize:12,gridColumn:"1/-1"}}>Naziv stavke<input disabled={locked} value={row.name} onChange={e=>patch(i,{name:e.target.value})} style={{...field,marginTop:4}}/></label>
    </div>}
    {!locked&&row.included&&<button type="button" onClick={()=>split(i)} disabled={rows.length>=300} style={{marginTop:9,background:"transparent",border:"1px solid #64748b",borderRadius:7,color:"#cbd5e1",padding:"6px 9px",cursor:"pointer"}}>+ Podijeli poziciju na još jednu prostoriju</button>}
   </article>)}</div>
   {!locked&&<>
    {summaries.length>0&&<p role="alert" style={{color:"#fca5a5"}}>Zbir raspoređenih količina premašuje količinu iz ponude za {summaries.length} pozicija. Smanji količine prije potvrde.</p>}
    {incomplete.length>0&&<p style={{color:"#fbbf24"}}>{incomplete.length} označenih pozicija još nemaju ispravnu vrstu, prostoriju, naziv ili količinu.</p>}
    {!rooms.length&&<p style={{color:"#fbbf24"}}>Za gradilište još nisu kreirane prostorije. Dodaj ih prije potvrde.</p>}
    <div style={{display:"flex",gap:10,alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",borderTop:"1px solid #334155",paddingTop:14,marginTop:15}}>
     <button type="button" disabled={busy||rows.length>=300} onClick={addManual} style={{...action,background:"#334155"}}>+ Dodaj poziciju</button>
     <button type="button" disabled={!valid||busy} onClick={confirm} style={{...action,background:"#15803d",borderColor:"#22c55e",opacity:valid?1:.5}}>Potvrdi plan ({selected.length} pozicija)</button>
    </div>
    <small style={{display:"block",marginTop:10,color:"#94a3b8"}}>Poništavanje oznake isključuje poziciju iz plana. Podjela pozicije ne smije povećati ukupnu količinu iz ponude. Potvrda ne mijenja stvarnu potrošnju.</small>
   </>}
  </>}
 </section>;
}
