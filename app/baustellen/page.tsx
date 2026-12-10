"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { readAppLanguage } from "../lib/language";

const translations: any = {
  de: {
    dashboard: "Dashboard",
    archive: "Archiv",
    title: "Baustellen",
    overview: "Übersicht aktiver Baustellen",
    newSite: "Neue Baustelle",
    siteName: "Name der Baustelle",
    location: "Ort",
    description: "Beschreibung der Baustelle",
    save: "Baustelle speichern",
    enterName: "Bitte Namen der Baustelle eingeben",
    empty: "Keine aktiven Baustellen.",
    status: "Status",
    active: "Aktiv",
  },
  ba: {
    dashboard: "Dashboard",
    archive: "Arhiva",
    title: "Baustelle",
    overview: "Pregled aktivnih Baustelle",
    newSite: "Nova Baustelle",
    siteName: "Naziv Baustelle",
    location: "Lokacija",
    description: "Opis Baustelle",
    save: "Sačuvaj Baustelle",
    enterName: "Unesi naziv Baustelle",
    empty: "Nema aktivnih Baustelle.",
    status: "Status",
    active: "Aktiv",
  },
  uz: {
    dashboard: "Dashboard",
    archive: "Arxiv",
    title: "Obyektlar",
    overview: "Faol obyektlar ro‘yxati",
    newSite: "Yangi obyekt",
    siteName: "Obyekt nomi",
    location: "Manzil",
    description: "Obyekt tavsifi",
    save: "Saqlash",
    enterName: "Obyekt nomini kiriting",
    empty: "Faol obyektlar yo‘q.",
    status: "Holat",
    active: "Faol",
  },
  en: {
    dashboard: "Dashboard",
    archive: "Archive",
    title: "Construction Sites",
    overview: "Overview of active construction sites",
    newSite: "New Site",
    siteName: "Site name",
    location: "Location",
    description: "Site description",
    save: "Save Site",
    enterName: "Enter site name",
    empty: "No active construction sites.",
    status: "Status",
    active: "Active",
  },

  cz: {
    dashboard: "Dashboard",
    archive: "Archiv",
    title: "Stavby",
    overview: "Přehled aktivních staveb",
    newSite: "Nová stavba",
    siteName: "Název stavby",
    location: "Místo",
    description: "Popis stavby",
    save: "Uložit stavbu",
    enterName: "Zadejte název stavby",
    empty: "Nejsou žádné aktivní stavby.",
    status: "Stav",
    active: "Aktivní",
  },
};

export default function BaustellenPage() {
  const [naziv, setNaziv] = useState("");
  const [lokacija, setLokacija] = useState("");
  const [opis, setOpis] = useState("");
  const [baustellen, setBaustellen] = useState<any[]>([]);
  const [lang, setLang] = useState("ba");
  const [isAdmin,setIsAdmin]=useState(false);
  const [scheduled,setScheduled]=useState<string[]>([]);
  const [saving,setSaving]=useState(false);
  const [loadError,setLoadError]=useState(false);

  const t = translations[lang] || translations.ba;

  useEffect(() => {
    const savedLang = readAppLanguage();
    setLang(savedLang);
    void loadBaustellen();
    const refresh=()=>{if(document.visibilityState==="visible")void loadBaustellen();};
    window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
    const timer=window.setInterval(refresh,60000);
    return ()=>{window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh);window.clearInterval(timer);};
  }, []);

  const msg=({de:{load:"Baustellen konnten nicht geladen werden. Bitte erneut anmelden oder aktualisieren.",save:"Speichern fehlgeschlagen.",today:"Heute eingeplant"},ba:{load:"Gradilišta nisu učitana. Prijavi se ponovo ili osvježi.",save:"Spremanje nije uspjelo.",today:"Danas u rasporedu"},cz:{load:"Stavby nelze načíst. Přihlaste se znovu nebo obnovte stránku.",save:"Uložení selhalo.",today:"Dnes v rozvrhu"},uz:{load:"Obyektlar yuklanmadi. Qayta kiring yoki yangilang.",save:"Saqlanmadi.",today:"Bugungi reja"},en:{load:"Sites could not be loaded. Sign in again or refresh.",save:"Saving failed.",today:"Scheduled today"}} as Record<string,{load:string;save:string;today:string}>)[lang]||{load:"Baustellen konnten nicht geladen werden.",save:"Speichern fehlgeschlagen.",today:"Heute eingeplant"};
  async function loadBaustellen() {
    try{const res=await fetch("/api/baustellen-list",{cache:"no-store"});if(!res.ok)throw Error();
    const j=await res.json();setIsAdmin(j.isAdmin===true);setBaustellen(j.sites||[]);setScheduled(j.scheduled||[]);setLoadError(false);}
    catch{setIsAdmin(false);setLoadError(true);}
  }
  async function saveBaustelle() {
    if(!isAdmin||saving)return;
    if(!naziv.trim()){alert(t.enterName);return;}
    setSaving(true);
    try{const res=await fetch("/api/baustellen-list",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({naziv,lokacija,opis})});if(!res.ok)throw Error();
    setNaziv("");setLokacija("");setOpis("");await loadBaustellen();}catch{alert(msg.save);}finally{setSaving(false);}
  }

  return (
    <main
      style={{
        background: "#000",
        minHeight: "100vh",
        color: "white",
        padding: "clamp(12px, 4vw, 40px)",
      }}
    >
      <div style={topNavStyle}>
        <Link href="/dashboard" style={backLinkStyle}>
          ← {t.dashboard}
        </Link>

        <Link href="/baustellen/archiv" style={archiveLinkStyle}>
          {t.archive}
        </Link>
      </div>

      <h1 style={titleStyle}>{t.title}</h1>

      <p style={{ color: "#aaa", marginBottom: "21px" }}>{t.overview}</p>

      {isAdmin&&<div style={boxStyle}>
        <h2 style={{ marginBottom: "20px" }}>+ {t.newSite}</h2>

        <div style={formGridStyle}>
          <input
            placeholder={t.siteName}
            value={naziv}
            onChange={(e) => setNaziv(e.target.value)}
            style={inputStyle}
          />

          <input
            placeholder={t.location}
            value={lokacija}
            onChange={(e) => setLokacija(e.target.value)}
            style={inputStyle}
          />
        </div>

        <textarea
          placeholder={t.description}
          value={opis}
          onChange={(e) => setOpis(e.target.value)}
          style={textareaStyle}
        />

        <button onClick={saveBaustelle} disabled={saving} style={saveButtonStyle}>
          {t.save}
        </button>
      </div>}
      {loadError&&<p role="alert" style={{color:"#fbbf24"}}>{msg.load}</p>}
      <div style={{ display: "grid", gap: "20px" }}>
        {baustellen.length === 0 && <div style={emptyStyle}>{t.empty}</div>}

        {baustellen.map((b) => (
          <Link
            href={`/baustellen/${b.id}`}
            key={b.id}
            style={{ textDecoration: "none", color: "white" }}
          >
            <div style={cardStyle}>
              <h2 style={{ marginTop: 0 }}>{b.naziv}</h2>
              {!isAdmin&&scheduled.includes(String(b.id))&&<p style={{color:"#fbbf24",fontSize:14}}>{scheduled.indexOf(String(b.id))+1}. {msg.today}</p>}

              {b.lokacija && <p>{b.lokacija}</p>}

              {b.opis && (
                <p style={{ color: "#aaa", lineHeight: "1.5" }}>{b.opis}</p>
              )}

              <p style={{ color: "#22c55e", fontWeight: "bold" }}>
                {t.status}: {t.active}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

const topNavStyle: any = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "13px",
};

const backLinkStyle: any = {
  color: "#3b82f6",
  textDecoration: "none",
  fontWeight: "bold",
  fontSize: "18px",
};

const archiveLinkStyle: any = {
  color: "white",
  background: "#f97316",
  textDecoration: "none",
  fontWeight: "bold",
  fontSize: "18px",
  padding: "12px 20px",
  borderRadius: "12px",
};

const titleStyle: any = {
  fontSize: "clamp(22px, 2.4vw, 32px)",
  fontWeight: "bold",
  lineHeight: 1.2,
  margin: "0 0 8px",
};

const boxStyle: any = {
  background: "#111",
  padding: "25px",
  borderRadius: "20px",
  marginBottom: "40px",
};

const formGridStyle: any = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))",
  gap: "15px",
  marginBottom: "20px",
};

const inputStyle: any = {
  minWidth:0, width:"100%",boxSizing:"border-box",
  padding: "16px",
  borderRadius: "10px",
  border: "none",
  background: "#222",
  color: "white",
};

const textareaStyle: any = {
  boxSizing:"border-box",
  width: "100%",
  minHeight: "110px",
  padding: "16px",
  borderRadius: "10px",
  border: "none",
  background: "#222",
  color: "white",
  marginBottom: "20px",
  resize: "vertical",
  fontSize: "16px",
};

const saveButtonStyle: any = {
  background: "#2563eb",
  color: "white",
  padding: "14px 24px",
  border: "none",
  borderRadius: "10px",
  cursor: "pointer",
  fontWeight: "bold",
};

const cardStyle: any = {
  background: "#111",
  padding: "20px",
  borderRadius: "16px",
  cursor: "pointer",
};

const emptyStyle: any = {
  background: "#111",
  padding: "25px",
  borderRadius: "16px",
  color: "#aaa",
};