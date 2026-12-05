"use client";
import Link from "next/link";
import {useEffect,useState,useRef} from "react";
import {readAppLanguage,type AppLanguage} from "../../lib/language";
import {FUEL_TYPES,fuelLabels,fuelUnit,type FuelType} from "../../lib/vehicle-fuel-labels";
type Car={id:number;name:string;plate:string|null;fuels:FuelType[]};
const input={background:"#080808",color:"#fff",border:"1px solid #555",borderRadius:8,padding:12,width:"100%",boxSizing:"border-box" as const};
const button={background:"#0f766e",color:"#fff",border:0,borderRadius:8,padding:14,cursor:"pointer"};
export default function FuelPage(){
 const [lang,setLang]=useState<AppLanguage>("de"),[cars,setCars]=useState<Car[]>([]),[admin,setAdmin]=useState(false),[config,setConfig]=useState(false),[selected,setSelected]=useState<Car|null>(null),[fuel,setFuel]=useState<FuelType|"">(""),[types,setTypes]=useState<FuelType[]>([]),[quantity,setQuantity]=useState(""),[amount,setAmount]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [odometer,setOdometer]=useState(""),[fullTank,setFullTank]=useState(false);
 const key=useRef(""),lock=useRef(false);
 const t=fuelLabels[lang];
 const extra={
 de:{km:"Kilometerstand (km)",full:"Vollgetankt / vollständig geladen",none:"Dir ist derzeit kein Fahrzeug zugeordnet.",invalid:"Bitte gültigen Kilometerstand eingeben."},
 ba:{km:"Stanje kilometara (km)",full:"Pun rezervoar / potpuno napunjeno",none:"Trenutno nemaš zaduženo vozilo.",invalid:"Unesi ispravno stanje kilometara."},
 cz:{km:"Stav tachometru (km)",full:"Plná nádrž / plně nabito",none:"Momentálně nemáte přidělené vozidlo.",invalid:"Zadejte platný stav tachometru."},
 uz:{km:"Odometr ko‘rsatkichi (km)",full:"To‘liq bak / to‘liq quvvatlangan",none:"Sizga hozir mashina biriktirilmagan.",invalid:"Odometr ko‘rsatkichini to‘g‘ri kiriting."},
 en:{km:"Odometer reading (km)",full:"Full tank / fully charged",none:"You currently have no assigned vehicle.",invalid:"Enter a valid odometer reading."}
 }[lang];
 async function load(){try{const r=await fetch("/api/vehicle-fuel",{cache:"no-store"});if(!r.ok){setStatus(r.status===401?"login":"loadError");return;}const j=await r.json();setCars(j.cars);setAdmin(j.isAdmin);if(j.isAdmin&&new URLSearchParams(window.location.search).get("config")==="1")setConfig(true);}catch{setStatus("loadError");}finally{setLoading(false);}}
 useEffect(()=>{setLang(readAppLanguage());void load();},[]);
 function choose(c:Car){setSelected(c);setFuel(c.fuels.length===1?c.fuels[0]:"");setTypes([...c.fuels]);setQuantity("");setAmount("");setOdometer("");setFullTank(false);setStatus("");key.current="";}
 async function submit(){if(!selected||lock.current)return;
 if(!config&&(!/^\d{1,7}$/.test(odometer)||Number(odometer)>3000000)){setStatus("odometer");return;}
 if(config?!types.length:!fuel||!quantity.trim()||!amount.trim()||!Number.isFinite(Number(quantity.replace(",",".")))||Number(quantity.replace(",","."))<=0||!Number.isFinite(Number(amount.replace(",",".")))||Number(amount.replace(",","."))<0){setStatus("required");return;}
 lock.current=true;setBusy(true);setStatus("");
 try{if(!key.current)key.current=crypto.randomUUID();const r=await fetch("/api/vehicle-fuel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(config?{action:"config",carId:selected.id,fuels:types}:{action:"entry",id:key.current,carId:selected.id,fuel,quantity,amount,odometer,fullTank})});if(!r.ok){setStatus(r.status===401?"login":"error");return;}setStatus("success");setSelected(null);key.current="";await load();}catch{setStatus("error");}finally{lock.current=false;setBusy(false);}}
 return <main style={{background:"#000",color:"#fff",minHeight:"100dvh",padding:16,maxWidth:650,margin:"auto"}}>
 <Link href="/auta" style={{color:"#60a5fa"}}>{t.back}</Link><h1 style={{color:"#ff7900",fontSize:26}}>⛽ {t.title}</h1>
 {admin&&<button disabled={busy} style={{...button,background:config?"#d97706":"#333",marginBottom:12}} onClick={()=>{setConfig(!config);setSelected(null);setStatus("");}}>{config?t.title:t.admin}</button>}
 {status&&<p role="status" style={{color:status==="success"?"#4ade80":"#fbbf24"}}>{status==="odometer"?extra.invalid:t[status as keyof typeof t]||t.error}</p>}
 {loading? <p>…</p>:!selected?<><h2>{config?t.config:t.choose}</h2>{!cars.length&&<p>{extra.none}</p>}<div style={{display:"grid",gap:8}}>{cars.map(c=><button key={c.id} style={{...button,background:"#151515",border:"1px solid #444",textAlign:"left"}} onClick={()=>choose(c)}><strong>{c.name} {c.plate}</strong><div style={{color:"#aaa",fontSize:13}}>{c.fuels.length?c.fuels.map(f=>t[f]).join(" / "):t.unconfigured}</div></button>)}</div></>:<section style={{background:"#151515",borderRadius:12,padding:16,display:"grid",gap:12}}><button disabled={busy} style={{...button,background:"#333"}} onClick={()=>{setSelected(null);setStatus("");}}>{t.choose}</button><h2>{selected.name} {selected.plate}</h2>
 {config?<><strong>{t.config}</strong>{FUEL_TYPES.map(f=><label key={f} style={{padding:8}}><input type="checkbox" checked={types.includes(f)} disabled={busy} onChange={e=>setTypes(old=>e.target.checked?[...old,f]:old.filter(x=>x!==f))}/> {t[f]}</label>)}<button disabled={busy} style={button} onClick={submit}>{busy?t.saving:t.save}</button></>:selected.fuels.length===0?<p style={{color:"#fbbf24"}}>{t.unconfigured}</p>:<><label>{t.fuel}<select value={fuel} disabled={busy} onChange={e=>setFuel(e.target.value as FuelType)} style={input}><option value="">—</option>{selected.fuels.map(f=><option key={f} value={f}>{t[f]}</option>)}</select></label><label>{t.quantity} ({fuel?fuelUnit(fuel):"—"})<input inputMode="decimal" value={quantity} disabled={busy} onChange={e=>setQuantity(e.target.value)} style={input}/></label><label>{t.amount}<input inputMode="decimal" value={amount} disabled={busy} onChange={e=>setAmount(e.target.value)} style={input}/></label><label>{extra.km}<input inputMode="numeric" value={odometer} disabled={busy} onChange={e=>setOdometer(e.target.value)} style={input}/></label><label><input type="checkbox" checked={fullTank} disabled={busy} onChange={e=>setFullTank(e.target.checked)}/> {extra.full}</label><button disabled={busy} style={button} onClick={submit}>{busy?t.saving:t.save}</button></>}
 </section>}</main>;
}
