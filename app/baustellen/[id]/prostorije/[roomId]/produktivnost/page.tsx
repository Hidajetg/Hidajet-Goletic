"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import OfferPlanView from "../../../../../components/OfferPlanView";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "../../../../../lib/supabase";

const translations: any = {
  de: {
    back: "Zurück zum Raum",
    title: "Leistung",
    workDuration: "Arbeitsdauer",
    workHours: "Arbeitsstunden",
    productivityHours: "Leistungsstunden",
    difference: "Differenz",
    workHoursText: "Summe aller eingetragenen Arbeitsstunden in diesem Raum",
    productivityHoursText: "Summe aller freien Eingaben mit Einheit h",
    worker: "Mitarbeiter",
    workerMissing: "Angemeldeter Mitarbeiter wurde nicht gefunden",
    selectPosition: "Position auswählen",
    freeInput: "Freie Eingabe",
    manualInput: "manuelle Eingabe",
    backPositions: "Zurück zu den Positionen",
    workName: "Arbeitsbezeichnung",
    format: "Fliesenformat, z.B. 60x120",
    quantity: "Menge",
    add: "Hinzufügen",
    list: "Leistungsliste",
    noEntries: "Noch keine Einträge vorhanden.",
    employee: "Mitarbeiter",
    date: "Datum",
    delete: "Löschen",
    choosePosition: "Position auswählen.",
    loginAgain:
      "Angemeldeter Mitarbeiter wurde nicht gefunden. Bitte erneut anmelden.",
    enterQuantity: "Menge eingeben.",
    enterWorkName: "Arbeitsbezeichnung eingeben.",
    deleteConfirm: "Diesen Eintrag wirklich löschen?",
    loadError: "FEHLER BEIM LADEN DER LEISTUNG: ",
    loadHoursError: "FEHLER BEIM LADEN DER GESAMTSTUNDEN: ",
    saveError: "FEHLER BEIM SPEICHERN DER LEISTUNG: ",
    updateError: "FEHLER BEIM AKTUALISIEREN DER LEISTUNG: ",
    deleteError: "FEHLER BEIM LÖSCHEN DER LEISTUNG: ",
  },
  ba: {
    back: "Nazad na prostoriju",
    title: "Produktivnost",
    workDuration: "Trajanje posla",
    workHours: "Radni sati",
    productivityHours: "Sati u produktivnosti",
    difference: "Razlika",
    workHoursText: "Zbir svih sati dodanih u ovoj prostoriji",
    productivityHoursText: "Zbir svih slobodnih unosa sa jedinicom h",
    worker: "Radnik",
    workerMissing: "Nije pronađen prijavljeni radnik",
    selectPosition: "Odaberi poziciju",
    freeInput: "Slobodno dodavanje",
    manualInput: "ručni unos",
    backPositions: "Nazad na pozicije",
    workName: "Naziv posla",
    format: "Format keramike, npr. 60x120",
    quantity: "Količina",
    add: "Dodaj",
    list: "Lista učinka",
    noEntries: "Još nema unosa.",
    employee: "Radnik",
    date: "Datum",
    delete: "Obriši",
    choosePosition: "Odaberi poziciju.",
    loginAgain: "Nije pronađen prijavljeni radnik. Prijavi se ponovo.",
    enterQuantity: "Unesi količinu.",
    enterWorkName: "Unesi naziv posla.",
    deleteConfirm: "Da li želiš obrisati ovaj unos?",
    loadError: "GREŠKA KOD UČITAVANJA PRODUKTIVNOSTI: ",
    loadHoursError: "GREŠKA KOD UČITAVANJA SATI: ",
    saveError: "GREŠKA KOD SPREMANJA PRODUKTIVNOSTI: ",
    updateError: "GREŠKA KOD AŽURIRANJA PRODUKTIVNOSTI: ",
    deleteError: "GREŠKA KOD BRISANJA PRODUKTIVNOSTI: ",
  },
  uz: {
    back: "Xonaga qaytish",
    title: "Ish unumdorligi",
    workDuration: "Ish davomiyligi",
    workHours: "Ish soatlari",
    productivityHours: "Unumdorlik soatlari",
    difference: "Farq",
    workHoursText: "Ushbu xonaga kiritilgan barcha ish soatlari yig‘indisi",
    productivityHoursText: "h birligidagi barcha erkin kiritilgan soatlar yig‘indisi",
    worker: "Ishchi",
    workerMissing: "Kirish qilgan ishchi topilmadi",
    selectPosition: "Pozitsiyani tanlang",
    freeInput: "Erkin kiritish",
    manualInput: "qo‘lda kiritish",
    backPositions: "Pozitsiyalarga qaytish",
    workName: "Ish nomi",
    format: "Plitka formati, masalan 60x120",
    quantity: "Miqdor",
    add: "Qo‘shish",
    list: "Ishlar ro‘yxati",
    noEntries: "Hozircha yozuvlar yo‘q.",
    employee: "Ishchi",
    date: "Sana",
    delete: "O‘chirish",
    choosePosition: "Pozitsiyani tanlang.",
    loginAgain: "Kirish qilgan ishchi topilmadi. Qayta kiring.",
    enterQuantity: "Miqdorni kiriting.",
    enterWorkName: "Ish nomini kiriting.",
    deleteConfirm: "Ushbu yozuvni o‘chirmoqchimisiz?",
    loadError: "ISH UNUMDORLIGINI YUKLASHDA XATOLIK: ",
    loadHoursError: "SOATLARNI YUKLASHDA XATOLIK: ",
    saveError: "ISH UNUMDORLIGINI SAQLASHDA XATOLIK: ",
    updateError: "ISH UNUMDORLIGINI YANGILASHDA XATOLIK: ",
    deleteError: "ISH UNUMDORLIGINI O‘CHIRISHDA XATOLIK: ",
  },
  en: {
    back: "Back to room",
    title: "Productivity",
    workDuration: "Work duration",
    workHours: "Work hours",
    productivityHours: "Productivity hours",
    difference: "Difference",
    workHoursText: "Sum of all work hours added to this room",
    productivityHoursText: "Sum of all free entries with unit h",
    worker: "Worker",
    workerMissing: "Logged-in worker was not found",
    selectPosition: "Select position",
    freeInput: "Free input",
    manualInput: "manual input",
    backPositions: "Back to positions",
    workName: "Work name",
    format: "Tile format, e.g. 60x120",
    quantity: "Quantity",
    add: "Add",
    list: "Productivity list",
    noEntries: "No entries yet.",
    employee: "Worker",
    date: "Date",
    delete: "Delete",
    choosePosition: "Select position.",
    loginAgain: "Logged-in worker was not found. Please log in again.",
    enterQuantity: "Enter quantity.",
    enterWorkName: "Enter work name.",
    deleteConfirm: "Do you want to delete this entry?",
    loadError: "LOAD PRODUCTIVITY ERROR: ",
    loadHoursError: "LOAD HOURS ERROR: ",
    saveError: "SAVE PRODUCTIVITY ERROR: ",
    updateError: "UPDATE PRODUCTIVITY ERROR: ",
    deleteError: "DELETE PRODUCTIVITY ERROR: ",
  },

  cz: {
    back: "Zpět do místnosti",
    title: "Produktivita",
    workDuration: "Doba práce",
    workHours: "Pracovní hodiny",
    productivityHours: "Hodiny produktivity",
    difference: "Rozdíl",
    workHoursText: "Součet všech pracovních hodin přidaných k této místnosti",
    productivityHoursText: "Součet všech volných záznamů s jednotkou h",
    worker: "Pracovník",
    workerMissing: "Přihlášený pracovník nebyl nalezen",
    selectPosition: "Vyberte pozici",
    freeInput: "Volný zápis",
    manualInput: "ruční zadání",
    backPositions: "Zpět na pozice",
    workName: "Název práce",
    format: "Formát dlaždice, např. 60x120",
    quantity: "Množství",
    add: "Přidat",
    list: "Seznam produktivity",
    noEntries: "Zatím žádné záznamy.",
    employee: "Pracovník",
    date: "Datum",
    delete: "Smazat",
    choosePosition: "Vyberte pozici.",
    loginAgain: "Přihlášený pracovník nebyl nalezen. Přihlaste se znovu.",
    enterQuantity: "Zadejte množství.",
    enterWorkName: "Zadejte název práce.",
    deleteConfirm: "Chcete tento záznam smazat?",
    loadError: "CHYBA NAČTENÍ PRODUKTIVITY: ",
    loadHoursError: "CHYBA NAČTENÍ HODIN: ",
    saveError: "CHYBA ULOŽENÍ PRODUKTIVITY: ",
    updateError: "CHYBA AKTUALIZACE PRODUKTIVITY: ",
    deleteError: "CHYBA SMAZÁNÍ PRODUKTIVITY: ",
  },
};

const pozicije = [
{"key":"FUGEN","jedinica":"m²","label":{"de":"Verfugen","ba":"Fugiranje","uz":"Choklarni to‘ldirish","en":"Grouting","cz":"Spárování"}},
{"key":"ABDICHTUNG","jedinica":"m²","label":{"de":"Abdichtung","ba":"Hidroizolacija","uz":"Gidroizolyatsiya","en":"Waterproofing","cz":"Hydroizolace"}},
{"key":"GEHRUNG","jedinica":"lfm","label":{"de":"Gehrung","ba":"Obrada pod 45°","uz":"45° burchak kesish","en":"Mitre cutting","cz":"Řezání pod 45°"}},
{"key":"BODENAUSGLEICH","jedinica":"m²","label":{"de":"Bodenausgleich","ba":"Niveliranje poda","uz":"Polni tekislash","en":"Floor levelling","cz":"Vyrovnání podlahy"}},
{"key":"WANDAUSGLEICH","jedinica":"m²","label":{"de":"Wandausgleich","ba":"Izravnavanje zida","uz":"Devorni tekislash","en":"Wall levelling","cz":"Vyrovnání stěny"}},
{"key":"GRUNDIERUNG","jedinica":"m²","label":{"de":"Grundierung","ba":"Grundiranje","uz":"Gruntlash","en":"Priming","cz":"Penetrace"}},
{"key":"GEWEBE","jedinica":"m²","label":{"de":"Gewebe einbetten","ba":"Postavljanje mrežice","uz":"To‘r o‘rnatish","en":"Mesh installation","cz":"Vložení síťoviny"}},
{"key":"PUTZ","jedinica":"m²","label":{"de":"Verputzen","ba":"Malterisanje","uz":"Suvoq","en":"Plastering","cz":"Omítání"}},
{"key":"ESTRICH","jedinica":"m²","label":{"de":"Estricharbeiten","ba":"Izrada estriha","uz":"Pol qorishmasi","en":"Screeding","cz":"Potěr"}},
{"key":"BOHREN","jedinica":"Stk.","label":{"de":"Löcher bohren","ba":"Bušenje otvora","uz":"Teshik burg‘ilash","en":"Drilling holes","cz":"Vrtání otvorů"}},
{"key":"ABDECKEN","jedinica":"m²","label":{"de":"Abdeckarbeiten","ba":"Zaštita površina","uz":"Yuzalarni himoyalash","en":"Surface protection","cz":"Zakrytí ploch"}},
{"key":"DEMONTAGE","jedinica":"","label":{"de":"Demontagearbeiten","ba":"Demontaža","uz":"Demontaj","en":"Dismantling","cz":"Demontáž"}},
{"key":"REPARATUR","jedinica":"","label":{"de":"Ausbesserungsarbeiten","ba":"Popravke","uz":"Ta’mirlash","en":"Repairs","cz":"Opravy"}},
{"key":"TRANSPORT","jedinica":"","label":{"de":"Materialtransport","ba":"Transport materijala","uz":"Material tashish","en":"Material transport","cz":"Přeprava materiálu"}},
{"key":"HILFE","jedinica":"","label":{"de":"Hilfsarbeiten","ba":"Pomoćni radovi","uz":"Yordamchi ishlar","en":"Assisting work","cz":"Pomocné práce"}},
{"key":"REINIGUNG","jedinica":"","label":{"de":"Reinigung","ba":"Čišćenje","uz":"Tozalash","en":"Cleaning","cz":"Úklid"}},
  {
    key: "BODEN",
    jedinica: "m²",
    label: {
      de: "Boden verfliesen",
      ba: "Pod",
      uz: "Pol",
      en: "Floor",
      cz: "Podlaha",
    },
  },
  {
    key: "WAND",
    jedinica: "m²",
    label: {
      de: "Wand verfliesen",
      ba: "Zid",
      uz: "Devor",
      en: "Wall",
      cz: "Stěna",
    },
  },
  {
    key: "SOCKEL",
    jedinica: "lfm",
    label: {
      de: "Sockelleiste",
      ba: "Cokla",
      uz: "Plintus",
      en: "Skirting",
      cz: "Sokl",
    },
  },
  {
    key: "STUFENSOCKEL",
    jedinica: "lfm",
    label: {
      de: "Stufensockel",
      ba: "Cokla stepenica",
      uz: "Zina plintusi",
      en: "Stair skirting",
      cz: "Schodový sokl",
    },
  },
  {
    key: "SCHIENE",
    jedinica: "lfm",
    label: {
      de: "Schiene",
      ba: "Šina",
      uz: "Profil",
      en: "Profile",
      cz: "Profil",
    },
  },
  {
    key: "SILIKON",
    jedinica: "lfm",
    label: {
      de: "Silikon bis 5 mm",
      ba: "Silikon do 5 mm",
      uz: "Silikon 5 mm gacha",
      en: "Silicone up to 5 mm",
      cz: "Silikon do 5 mm",
    },
  },
  {
    key: "ACRYL",
    jedinica: "lfm",
    label: {
      de: "Acryl bis 5 mm",
      ba: "Akril do 5 mm",
      uz: "Akril 5 mm gacha",
      en: "Acrylic up to 5 mm",
      cz: "Akryl do 5 mm",
    },
  },
  {
    key: "STUFEN",
    jedinica: "lfm",
    label: {
      de: "Stufen",
      ba: "Stepenice",
      uz: "Zinalar",
      en: "Stairs",
      cz: "Schody",
    },
  },
  {
    key: "FREE",
    jedinica: "",
    label: {
      de: "Freie Eingabe",
      ba: "Slobodno dodavanje",
      uz: "Erkin kiritish",
      en: "Free input",
      cz: "Volný zápis",
    },
  },
];

export default function ProduktivnostPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get("mode");
  const requestedDate = searchParams.get("datum");
  const mode = requestedMode === "quantity" ? "quantity" : requestedMode === "hours" || (!requestedMode && requestedDate) ? "hours" : "menu";
  const [lang, setLang] = useState("ba");
  useEffect(() => { setLang(localStorage.getItem("lang") || "ba"); }, []);
  const base = `/baustellen/${params.id}/prostorije/${params.roomId}/produktivnost`;
  const dateSuffix = requestedDate ? `&datum=${encodeURIComponent(requestedDate)}` : "";
  const t = translations[lang] || translations.ba;
  const menuLabels: Record<string,string[]> = {
    ba: ["Produktivnost i mjerenje", "Dnevni unos", "Završno mjerenje", "Koliko sati sam radio na pojedinoj poziciji?", "Koliko sam stvarno izveo radova?", "Jedinica: sati (h)", "Jedinice: m², lfm, kom"],
    de: ["Leistung und Aufmaß", "Tageseingabe", "Aufmaß", "Wie viele Stunden habe ich je Position gearbeitet?", "Welche Arbeitsmengen habe ich tatsächlich ausgeführt?", "Einheit: Stunden (h)", "Einheiten: m², lfm, Stk."],
    en: ["Productivity and measurement", "Daily entry", "Final measurement", "How many hours did I spend on each task?", "How much work did I actually complete?", "Unit: hours (h)", "Units: m², lfm, pcs"],
    uz: ["Unumdorlik va o‘lchov", "Kunlik ish", "Yakuniy o‘lchov", "Har bir ishga necha soat sarfladim?", "Amalda qancha ish bajardim?", "Birlik: soat (h)", "Birliklar: m², pog. m, dona"],
    cz: ["Produktivita a měření", "Denní záznam", "Konečné měření", "Kolik hodin jsem pracoval na jednotlivých položkách?", "Kolik práce jsem skutečně provedl?", "Jednotka: hodiny (h)", "Jednotky: m², bm, ks"]
  };
  const labels = menuLabels[lang] || menuLabels.ba;
  if (mode !== "menu") return <ProductivityEntry key={mode + dateSuffix} />;
  return <main style={styles.page}>
    <section style={{maxWidth:800,margin:"0 auto",background:"#121212",borderRadius:18,padding:"clamp(14px, 3vw, 18px)"}}>
      <Link href={`/baustellen/${params.id}/prostorije/${params.roomId}`} style={{...styles.backLink,fontWeight:400,color:"#6595ff",fontSize:14}}>← {t.back}</Link>
      <h1 style={{...styles.title,fontSize:18,marginTop:16,marginBottom:14}}>{labels[0]}</h1>
      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {(["hours","quantity"] as const).map((value,index)=>{
          const daily = index === 0;
          const accent = daily ? "#86baff" : "#7de4b1";
          const secondary = daily ? "#c3ddff" : "#b9ebd3";
          return <Link key={value} href={`${base}?mode=${value}${dateSuffix}`} style={{display:"flex",alignItems:"center",gap:12,padding:"18px 16px",minHeight:108,borderRadius:12,background:daily?"#153457":"#154537",color:"#fff",textDecoration:"none",WebkitTapHighlightColor:"transparent"}}>
            <svg aria-hidden="true" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}>
              {daily ? <><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l-3.5 3.5"/></> : <><rect x="2" y="8" width="20" height="8" rx="1.5" transform="rotate(45 12 12)"/><path d="m6.3 7.7 2-2m1.5 5.5 2-2m1.5 5.5 2-2m1.5 5.5 2-2"/></>}
            </svg>
            <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:7}}>
              <strong style={{fontSize:18,lineHeight:1.25,textTransform:"uppercase"}}>{labels[index+1]}</strong>
              <span style={{fontSize:15,lineHeight:1.45,color:secondary}}>{labels[index+3]}</span>
              <small style={{fontSize:13,lineHeight:1.4,color:secondary}}>{labels[index+5]}</small>
            </div>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="m9 6 6 6-6 6"/></svg>
          </Link>;
        })}
      </div>
    </section>
  </main>;
}

function ProductivityEntry() {
  const params = useParams();
  const searchParams = useSearchParams();
  const requestedDate = searchParams.get("datum");
  const productivityDate = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ? requestedDate : new Date().toLocaleDateString("en-CA");

  const baustelleId = String(params.id);
  const roomId = String(params.roomId);

  const [lang, setLang] = useState("ba");
  const mode = searchParams.get("mode") === "quantity" ? "quantity" : "hours";
  const [history, setHistory] = useState<any[]>([]);
  async function loadPositionHistory() {
    const rows:any[] = [];
    for(let offset=0; ;offset+=1000){
      const {data,error}=await supabase.from("produktivnost").select("pozicija,jedinica,radnik").order("id").range(offset,offset+999);
      if(error) break;
      rows.push(...(data||[]));
      if(!data || data.length<1000) break;
    }
    setHistory(rows);
  }
  useEffect(()=>{void loadPositionHistory();},[]);
  const modeText:Record<string,string[]>={de:["Tageseingabe (h)","Aufmaß"],ba:["Dnevni unos (h)","Završno mjerenje"],uz:["Kunlik ish (soat)","Yakuniy o‘lchov"],en:["Daily entry (h)","Final measurement"],cz:["Denní záznam (h)","Konečné měření"]};

  const [radnik, setRadnik] = useState("");
  const [aktivnaPozicija, setAktivnaPozicija] = useState<any | null>(null);

  const [kolicina, setKolicina] = useState("");
  const [format, setFormat] = useState("");

  const [slobodniNaziv, setSlobodniNaziv] = useState("");
  const [slobodnaJedinica, setSlobodnaJedinica] = useState(mode === "hours" ? "h" : "m²");

  const [unosi, setUnosi] = useState<any[]>([]);
  // Ponuda se učitava samo kada radnik otvori kontrolu na dnu stranice.
  const [offerPlanOpen, setOfferPlanOpen] = useState(false);
  const [ukupnoSati, setUkupnoSati] = useState(0);

  const t = translations[lang] || translations.ba;

  const visibleEntries = unosi.filter(row => mode === "hours" ? String(row.jedinica || "").trim().toLowerCase() === "h" : !!String(row.jedinica || "").trim() && String(row.jedinica).trim().toLowerCase() !== "h");
  const ukupnoProduktivnostSati = unosi.reduce((total, row) => {
    if (String(row.jedinica).toLowerCase() === "h") {
      return total + Number(row.kolicina || 0);
    }

    return total;
  }, 0);

  const razlikaSati = ukupnoSati - ukupnoProduktivnostSati;

  useEffect(() => {
    const savedLang = localStorage.getItem("lang") || "ba";
    setLang(savedLang);

    const prijavljeniRadnik =
      localStorage.getItem("worker_name") ||
      localStorage.getItem("worker_ime") ||
      localStorage.getItem("worker") ||
      localStorage.getItem("radnik") ||
      localStorage.getItem("ime") ||
      localStorage.getItem("username") ||
      localStorage.getItem("logged_worker") ||
      localStorage.getItem("loggedWorker") ||
      localStorage.getItem("current_worker") ||
      "";

    setRadnik(prijavljeniRadnik);

    loadProduktivnost();
    loadUkupnoSati();
  }, []);


  const sortedPositions = [...pozicije].filter(p=>p.key==="FREE"||mode==="hours"||p.jedinica).map(p=>({...p,jedinica:p.key!=="FREE"&&mode==="hours"?"h":p.jedinica})).sort((a,b)=>{
    if(a.key==="FREE") return -1;
    if(b.key==="FREE") return 1;
    const aliases:Record<string,string[]>={BODEN:["boden flesin","boden  verflisen","ich habe fliesen auf den boden geklebt","ich habe eine fliese auf den boden geklebt","fliesen auf dem boden verlegen"],WAND:["wand flesin","wand verflisen","die wand fliesen","ich habe eine fliese an die wand geklebt","ich habe fliesen an die wand geklebt","fliesen an die wand verlegen"],FUGEN:["fuge","ich habe eine fuge gemacht"],SILIKON:["silikon","ich habe silikon gemacht"],SOCKEL:["sockel / lajsna","sockel"],SCHIENE:["schiene / lajsna"],ABDICHTUNG:["isolierung","ich habe isoliert"],GEHRUNG:["gejrung","gerung"],REPARATUR:["reparieren"],TRANSPORT:["fliesentransport"]};
    const score=(p:any,personal:boolean)=>history.filter(row=>(mode==="hours"?row.jedinica==="h":row.jedinica!=="h")&&(!personal||row.radnik===radnik)&&[p.key,...Object.values(p.label),...(aliases[p.key]||[])].some(v=>String(v).trim().toLowerCase()===String(row.pozicija).trim().toLowerCase().replace(/\.$/,""))).length;
    return score(b,true)-score(a,true)||score(b,false)-score(a,false);
  });
  function labelPozicije(p: any) {
    return p.label?.[lang] || p.label?.ba || p.key;
  }

  function prikazSpremljenePozicije(value: string) {
    const raw = String(value || "").trim();
    const normalized = raw.toLocaleLowerCase();

    for (const p of pozicije) {
      if (p.key === "FREE") continue;

      const knownValues = [p.key, ...Object.values(p.label || {})].map((v) =>
        String(v).trim().toLocaleLowerCase()
      );

      if (knownValues.includes(normalized)) {
        return labelPozicije(p);
      }
    }

    // Slobodno upisan naziv korisnika ostaje nepromijenjen.
    return raw;
  }

  function isFreePosition(p: any) {
    return p.key === "FREE";
  }

  async function loadProduktivnost() {
    const { data, error } = await supabase
      .from("produktivnost")
      .select("*")
      .eq("baustelle_id", Number(baustelleId))
      .eq("room_id", Number(roomId))
      .order("id", { ascending: false });

    if (error) {
      alert(t.loadError + error.message);
      return;
    }

    setUnosi(data || []);
  }

  async function loadUkupnoSati() {
    const { data, error } = await supabase
      .from("baustelle_hours")
      .select("sati, ukupno_sati, room_id, baustelle_id")
      .eq("baustelle_id", Number(baustelleId))
      .eq("room_id", Number(roomId));

    if (error) {
      alert(t.loadHoursError + error.message);
      setUkupnoSati(0);
      return;
    }

    const suma = (data || []).reduce((total, row) => {
      return total + Number(row.sati ?? row.ukupno_sati ?? 0);
    }, 0);

    setUkupnoSati(Number(suma.toFixed(2)));
  }

  async function dodajProduktivnost() {
    if (!aktivnaPozicija) {
      alert(t.choosePosition);
      return;
    }

    if (!radnik) {
      alert(t.loginAgain);
      return;
    }

    const brojKolicina = Number(String(kolicina).replace(",", "."));

    if (!kolicina || !Number.isFinite(brojKolicina) || brojKolicina <= 0) {
      alert(t.enterQuantity);
      return;
    }

    let nazivZaSpremanje = aktivnaPozicija.label.de;
    let jedinicaZaSpremanje = aktivnaPozicija.jedinica;
    let napomena = "";

    if (isFreePosition(aktivnaPozicija)) {
      if (!slobodniNaziv.trim()) {
        alert(t.enterWorkName);
        return;
      }

      nazivZaSpremanje = slobodniNaziv.trim();
      jedinicaZaSpremanje = mode==="hours" ? "h" : slobodnaJedinica;
    }

    if (
      (aktivnaPozicija.key === "BODEN" || aktivnaPozicija.key === "WAND") &&
      format.trim()
    ) {
      napomena = `Format: ${format.trim()}`;
    }

    const { error } = await supabase.from("produktivnost").insert([
      {
        baustelle_id: Number(baustelleId),
        room_id: Number(roomId),
        datum: productivityDate,
        radnik,
        pozicija: nazivZaSpremanje,
        kolicina: brojKolicina,
        jedinica: jedinicaZaSpremanje,
        napomena,
      },
    ]);

    if (error) {
      alert(t.saveError + error.message);
      return;
    }


    setKolicina("");
    setFormat("");
    setSlobodniNaziv("");
    setSlobodnaJedinica(mode==="hours"?"h":"m²");
    setAktivnaPozicija(null);

    void loadPositionHistory();
    await loadProduktivnost();
    await loadUkupnoSati();
  }

  async function promijeniKolicinu(id: number, trenutna: number, promjena: number) {
    const novaKolicina = Number(trenutna) + promjena;

    if (novaKolicina <= 0) {
      await obrisiProduktivnost(id);
      return;
    }

    const { error } = await supabase
      .from("produktivnost")
      .update({ kolicina: novaKolicina })
      .eq("id", id);

    if (error) {
      alert(t.updateError + error.message);
      return;
    }

    await loadProduktivnost();
  }

  async function obrisiProduktivnost(id: number) {
    const potvrda = confirm(t.deleteConfirm);
    if (!potvrda) return;

    const { error } = await supabase
      .from("produktivnost")
      .delete()
      .eq("id", id);

    if (error) {
      alert(t.deleteError + error.message);
      return;
    }

    await loadProduktivnost();
  }

  return (
    <main style={styles.page}>
      <Link
        href={`/baustellen/${baustelleId}/prostorije/${roomId}/produktivnost?mode=menu${requestedDate ? `&datum=${encodeURIComponent(requestedDate)}` : ""}`}
        style={styles.backLink}
      >
        ← {t.title}
      </Link>

      <h1 style={{...styles.title,color:mode==="hours"?"#60a5fa":"#4ade80"}}>{(modeText[lang]||modeText.de)[mode==="hours"?0:1]}</h1>
      <p style={{marginBottom:16}}>{({ba:["Unesi samo utrošene sate po vrsti rada (h).","Unesi samo izmjerene količine (m², lfm, kom)."],de:["Nur Arbeitsdauer je Tätigkeit (h) eintragen.","Nur gemessene Mengen (m², lfm, Stk.) eintragen."],en:["Enter only time spent per activity (h).","Enter only measured quantities (m², lfm, pcs)."],uz:["Faqat ish vaqtini soatlarda kiriting.","Faqat o‘lchangan miqdorlarni kiriting."],cz:["Zadejte pouze čas práce v hodinách.","Zadejte pouze naměřené množství."]} as Record<string,string[]>)[lang]?.[mode==="hours"?0:1]}</p>


      {(!aktivnaPozicija ||
        (aktivnaPozicija && !isFreePosition(aktivnaPozicija))) && (
        <section style={styles.box}>
          <h2 style={styles.subtitle}>{t.selectPosition}</h2>

          <div style={styles.grid}>
            {sortedPositions.map((p) => {
              const inlineActive =
                !isFreePosition(p) &&
                aktivnaPozicija?.key === p.key;
              const canAdd =
                inlineActive &&
                Number(String(kolicina).replace(",", ".")) > 0;

              return (
                <div
                  key={p.key}
                  onClick={() => {
                    setAktivnaPozicija(p);
                    setKolicina("");
                    setFormat("");
                  }}
                  style={{
                    ...(isFreePosition(p)
                      ? styles.freeButton
                      : styles.positionButton),
                    cursor: "pointer",
                    ...(inlineActive
                      ? {
                          border: "2px solid #3b82f6",
                          boxShadow: "0 0 0 2px rgba(59,130,246,.18)",
                        }
                      : {}),
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      width: "100%",
                    }}
                  >
                    <strong style={{ flex: 1 }}>{labelPozicije(p)}</strong>

                    <span style={styles.unitText}>
                      {p.jedinica || t.manualInput}
                    </span>

                    {inlineActive && (
                      <>
                        <input
                          autoFocus
                          inputMode="decimal"
                          value={kolicina}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setKolicina(e.target.value)}
                          placeholder="0"
                          type="number"
                          step="0.01"
                          min="0"
                          style={{
                            width: 82,
                            padding: "10px 8px",
                            borderRadius: 9,
                            border: "1px solid #4b5563",
                            background: "#111827",
                            color: "white",
                            fontSize: 17,
                            textAlign: "right",
                          }}
                        />

                        {canAdd && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void dodajProduktivnost();
                            }}
                            style={{
                              border: "none",
                              borderRadius: 9,
                              background: "#16a34a",
                              color: "white",
                              padding: "10px 12px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            + {t.add}
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {inlineActive &&
                    (p.key === "BODEN" || p.key === "WAND") && (
                      <input
                        value={format}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setFormat(e.target.value)}
                        placeholder={t.format}
                        style={{
                          ...styles.input,
                          marginTop: 10,
                          marginBottom: 0,
                        }}
                      />
                    )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {aktivnaPozicija &&
        isFreePosition(aktivnaPozicija) && (
        <section style={styles.box}>
          <button
            onClick={() => {
              setAktivnaPozicija(null);
              setKolicina("");
              setFormat("");
              setSlobodniNaziv("");
              setSlobodnaJedinica(mode==="hours"?"h":"m²");
            }}
            style={styles.backButton}
          >
            ← {t.backPositions}
          </button>

          <h2 style={styles.groupTitle}>{labelPozicije(aktivnaPozicija)}</h2>

          {isFreePosition(aktivnaPozicija) && (
            <>
              <input
                value={slobodniNaziv}
                onChange={(e) => setSlobodniNaziv(e.target.value)}
                placeholder={t.workName}
                style={styles.input}
              />

              {mode==="quantity" ? <select
                value={slobodnaJedinica}
                onChange={(e) => setSlobodnaJedinica(e.target.value)}
                style={styles.input}
              >
                <option value="m²">m²</option>
                <option value="lfm">lfm</option>
                <option value="Stk.">Stk.</option>
                <option value="m">m</option>
              </select> : <strong>h</strong>}
            </>
          )}

          {(aktivnaPozicija.key === "BODEN" ||
            aktivnaPozicija.key === "WAND") && (
            <input
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              placeholder={t.format}
              style={styles.input}
            />
          )}

          <input
            value={kolicina}
            onChange={(e) => setKolicina(e.target.value)}
            placeholder={`${t.quantity} (${
              isFreePosition(aktivnaPozicija)
                ? slobodnaJedinica
                : aktivnaPozicija.jedinica
            })`}
            type="number"
            style={styles.input}
          />

          <button onClick={dodajProduktivnost} style={styles.saveButton}>
            {t.add}
          </button>
        </section>
      )}

      <section style={styles.box}>
        <h2 style={styles.subtitle}>
          {(modeText[lang]||modeText.de)[mode==="hours"?0:1]} ({visibleEntries.length})
        </h2>

        {visibleEntries.length === 0 && <p style={styles.emptyText}>{t.noEntries}</p>}

        {visibleEntries.map((u) => (
          <div key={u.id} style={styles.savedCard}>
            <strong>{prikazSpremljenePozicije(u.pozicija)}</strong>

            <div style={styles.savedQuantity}>
              {u.kolicina} {u.jedinica}
            </div>

            {u.napomena && <div style={styles.note}>{u.napomena}</div>}

            <div style={styles.note}>
              {t.employee}: {u.radnik}
            </div>

            <div style={styles.note}>
              {t.date}: {u.datum}
            </div>

            <div style={styles.buttonRow}>
              <button
                onClick={() => promijeniKolicinu(u.id, u.kolicina, 1)}
                style={styles.plusButton}
              >
                +
              </button>

              <button
                onClick={() => promijeniKolicinu(u.id, u.kolicina, -1)}
                style={styles.minusButton}
              >
                -
              </button>

              <button
                onClick={() => obrisiProduktivnost(u.id)}
                style={styles.deleteButton}
              >
                {t.delete}
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Poput materijala: kontrola ponude na kraju, zatvorena dok je radnik ne zatraži. */}
      {mode==="quantity" && <details style={styles.offerPlanDetails} onToggle={(e) => setOfferPlanOpen(e.currentTarget.open)}>
        <summary style={styles.offerPlanSummary}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: "block", fontSize: "15px" }}>
              {({ba:"Kontrola radova iz ponude",de:"Arbeitskontrolle laut Angebot",en:"Work control from offer",uz:"Taklifdagi ishlar nazorati",cz:"Kontrola prací z nabídky"} as Record<string,string>)[lang] || "Kontrola radova iz ponude"}
            </strong>
            <small style={{ display: "block", marginTop: 4, color: "#b6c8df", fontSize: "12px", lineHeight: 1.4 }}>
              {({ba:"Otvori planirane radove, izvedene količine i preostalo.",de:"Geplante Arbeiten, erfasste Mengen und Rest anzeigen.",en:"View planned, completed and remaining work.",uz:"Rejalashtirilgan, bajarilgan va qolgan ishlarni ko‘rish.",cz:"Zobrazit plánované, provedené a zbývající práce."} as Record<string,string>)[lang] || "Otvori kontrolu radova."}
            </small>
          </span>
          <span aria-hidden="true" style={{ fontSize: "20px", color: "#93c5fd", padding: "0 5px" }}>▾</span>
        </summary>
        <div style={{ padding: "0 8px 8px" }}>
          {offerPlanOpen && <OfferPlanView
            siteId={baustelleId}
            roomId={roomId}
            kind="work"
            lang={lang}
            refreshKey={unosi}
            canEnter
            entryDate={productivityDate}
            onSaved={() => void loadProduktivnost()}
          />}
        </div>
      </details>}
    </main>
  );
}

const styles: any = {
  offerPlanDetails: {
    background: "#0f172a",
    border: "1px solid #2563eb",
    borderRadius: "13px",
    marginTop: "16px",
    overflow: "hidden",
  },
  offerPlanSummary: {
    cursor: "pointer",
    display: "flex",
    gap: "12px",
    alignItems: "center",
    minHeight: "56px",
    padding: "13px 15px",
    color: "#f8fafc",
    WebkitTapHighlightColor: "transparent",
  },
  page: {
    background: "#000",
    minHeight: "100vh",
    color: "white",
    padding: "clamp(10px, 3vw, 22px)",
    paddingBottom: "max(54px, env(safe-area-inset-bottom))",
  },
  backLink: {
    color: "#3b82f6",
    textDecoration: "none",
    fontWeight: "bold",
  },
  title: {
    fontSize: "16px",
    fontWeight: "bold",
    marginTop: "12px",
    marginBottom: "16px",
  },
  infoBox: {
    background: "#111",
    padding: "20px",
    borderRadius: "20px",
    marginBottom: "30px",
    border: "1px solid #222",
  },
  infoTitle: {
    margin: 0,
    marginBottom: "18px",
    color: "#60a5fa",
  },
  hoursGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "15px",
  },
  hourCard: {
    background: "#1f1f1f",
    padding: "18px",
    borderRadius: "16px",
    border: "1px solid #333",
  },
  hourLabel: {
    color: "#aaa",
    marginBottom: "8px",
    fontWeight: "bold",
  },
  infoNumber: {
    fontSize: "34px",
    fontWeight: "bold",
    margin: 0,
  },
  infoSmall: {
    color: "#aaa",
    marginTop: "8px",
  },
  box: {
    background: "#111",
    padding: "20px",
    borderRadius: "20px",
    marginBottom: "30px",
  },
  subtitle: {
    marginBottom: "20px",
  },
  input: {
    width: "100%",
    padding: "16px",
    marginBottom: "15px",
    borderRadius: "10px",
    border: "none",
    background: "#222",
    color: "white",
    fontSize: "16px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
    gap: "15px",
  },
  positionButton: {
    background: "#222",
    color: "white",
    border: "1px solid #333",
    borderRadius: "16px",
    padding: "22px",
    textAlign: "left",
    cursor: "pointer",
    fontSize: "18px",
    display: "grid",
    gap: "8px",
  },
  freeButton: {
    background: "#0f766e",
    color: "white",
    border: "1px solid #14b8a6",
    borderRadius: "16px",
    padding: "22px",
    textAlign: "left",
    cursor: "pointer",
    fontSize: "18px",
    display: "grid",
    gap: "8px",
  },
  unitText: {
    color: "#aaa",
    fontSize: "15px",
  },
  backButton: {
    background: "#222",
    color: "#60a5fa",
    border: "1px solid #333",
    padding: "12px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "bold",
    marginBottom: "20px",
  },
  groupTitle: {
    color: "#60a5fa",
    marginBottom: "20px",
    fontSize: "32px",
  },
  saveButton: {
    background: "#16a34a",
    color: "white",
    padding: "16px 25px",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "16px",
  },
  emptyText: {
    color: "#999",
  },
  savedCard: {
    background: "#222",
    padding: "18px",
    borderRadius: "14px",
    marginTop: "15px",
  },
  savedQuantity: {
    marginTop: "10px",
    color: "#ddd",
  },
  note: {
    marginTop: "8px",
    color: "#aaa",
  },
  buttonRow: {
    display: "flex",
    gap: "10px",
    marginTop: "15px",
  },
  plusButton: {
    background: "#16a34a",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "12px 18px",
    fontWeight: "bold",
    cursor: "pointer",
  },
  minusButton: {
    background: "#f59e0b",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "12px 18px",
    fontWeight: "bold",
    cursor: "pointer",
  },
  deleteButton: {
    background: "#dc2626",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "12px 18px",
    fontWeight: "bold",
    cursor: "pointer",
  },
};