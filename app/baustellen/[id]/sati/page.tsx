"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { saveHoursOnServer } from "../../../lib/save-hours-on-server";
import {
  APP_LANGUAGES,
  type AppLanguage,
  readAppLanguage,
  saveAppLanguage,
} from "../../../lib/language";

const translations: Record<AppLanguage, Record<string, string>> = {
  de: {
    overlapError: "Die Arbeitszeit überschneidet sich mit einem bestehenden Eintrag. Bitte korrigiere Beginn oder Ende.",
    breakRequired: "Bitte trage für diesen Arbeitstag insgesamt mindestens 30 Minuten Pause ein.",
    invalidTime: "Das Ende muss nach dem Beginn liegen.",
    invalidBreak: "Bitte überprüfe die Pausendauer.",
    missingFields: "Bitte wähle Mitarbeiter, Datum, Beginn und Ende aus.",
    back: "← Zurück",
    title: "Arbeitsstunden",
    totalRoom: "Gesamtstunden in diesem Raum",
    totalSite: "Gesamtstunden auf der Baustelle",
    totalHours: "Gesamtstunden",
    entriesCount: "Anzahl der Einträge",
    noWorkers: "Keine Mitarbeiter",
    workDay: "Arbeitstag",
    vacation: "Urlaub",
    sickLeave: "Krankenstand",
    holiday: "Feiertag",
    start: "Beginn",
    end: "Ende",
    noBreak: "Keine Pause",
    breakLabel: "Pause",
    descriptionPlaceholder:
      "Arbeitsbeschreibung, z.B. WC-Fliesen, Untergrundvorbereitung, Silikonarbeiten...",
    currentEntry: "Aktueller Eintrag",
    save: "Speichern",
    recordedHours: "Erfasste Stunden",
    noHours: "Noch keine Stunden erfasst.",
    date: "Datum",
    type: "Typ",
    description: "Arbeitsbeschreibung",
    total: "Gesamt",
    delete: "Löschen",
    selectWorker: "Mitarbeiter auswählen",
    loadError: "FEHLER BEIM LADEN DER STUNDEN",
    saveError: "FEHLER BEIM SPEICHERN DER STUNDEN",
    deleteConfirm: "Diesen Eintrag wirklich löschen?",
    deleteError: "FEHLER BEIM LÖSCHEN DER STUNDEN",
    language: "Sprache",
  },
  ba: {
    overlapError: "Radno vrijeme se preklapa s postojećim unosom. Ispravi početak ili kraj.",
    breakRequired: "Unesi ukupno najmanje 30 minuta pauze za ovaj radni dan.",
    invalidTime: "Kraj rada mora biti nakon početka.",
    invalidBreak: "Provjeri trajanje pauze.",
    missingFields: "Odaberi radnika, datum, početak i kraj rada.",
    back: "← Nazad",
    title: "Radni sati",
    totalRoom: "Ukupno sati u ovoj prostoriji",
    totalSite: "Ukupno sati na ovoj bausteli",
    totalHours: "Ukupno sati",
    entriesCount: "Broj unosa",
    noWorkers: "Nema radnika",
    workDay: "Radni dan",
    vacation: "Godišnji odmor",
    sickLeave: "Bolovanje",
    holiday: "Praznik",
    start: "Početak",
    end: "Kraj",
    noBreak: "Bez pauze",
    breakLabel: "Pauza",
    descriptionPlaceholder:
      "Opis posla, npr. WC pločice, priprema podloge, silikoniranje...",
    currentEntry: "Trenutni unos",
    save: "Sačuvaj",
    recordedHours: "Upisani sati",
    noHours: "Još nema upisanih sati.",
    date: "Datum",
    type: "Vrsta",
    description: "Opis posla",
    total: "Ukupno",
    delete: "Izbriši",
    selectWorker: "Odaberi radnika",
    loadError: "GREŠKA PRI UČITAVANJU SATI",
    saveError: "GREŠKA PRI ČUVANJU SATI",
    deleteConfirm: "Da li stvarno želiš izbrisati ovaj unos?",
    deleteError: "GREŠKA PRI BRISANJU SATI",
    language: "Jezik",
  },
  uz: {
    overlapError: "Ish vaqti avvalgi yozuv bilan ustma-ust tushmoqda. Boshlanish yoki tugash vaqtini tuzating.",
    breakRequired: "Ushbu ish kuni uchun jami kamida 30 daqiqa tanaffus kiriting.",
    invalidTime: "Tugash vaqti boshlanish vaqtidan keyin bo‘lishi kerak.",
    invalidBreak: "Tanaffus davomiyligini tekshiring.",
    missingFields: "Ishchi, sana, boshlanish va tugash vaqtini tanlang.",
    back: "← Orqaga",
    title: "Ish soatlari",
    totalRoom: "Bu xonadagi jami soatlar",
    totalSite: "Qurilish obyektidagi jami soatlar",
    totalHours: "Jami soatlar",
    entriesCount: "Yozuvlar soni",
    noWorkers: "Ishchilar yo‘q",
    workDay: "Ish kuni",
    vacation: "Ta’til",
    sickLeave: "Kasallik ta’tili",
    holiday: "Bayram kuni",
    start: "Boshlanish",
    end: "Tugash",
    noBreak: "Tanaffussiz",
    breakLabel: "Tanaffus",
    descriptionPlaceholder:
      "Ish tavsifi, masalan: WC plitka, asos tayyorlash, silikon ishlari...",
    currentEntry: "Joriy yozuv",
    save: "Saqlash",
    recordedHours: "Kiritilgan soatlar",
    noHours: "Hali soatlar kiritilmagan.",
    date: "Sana",
    type: "Turi",
    description: "Ish tavsifi",
    total: "Jami",
    delete: "O‘chirish",
    selectWorker: "Ishchini tanlang",
    loadError: "SOATLARNI YUKLASHDA XATO",
    saveError: "SOATLARNI SAQLASHDA XATO",
    deleteConfirm: "Bu yozuvni o‘chirmoqchimisiz?",
    deleteError: "SOATLARNI O‘CHIRISHDA XATO",
    language: "Til",
  },
  cz: {
    overlapError: "Pracovní doba se překrývá s existujícím záznamem. Upravte začátek nebo konec.",
    breakRequired: "Pro tento pracovní den zadejte celkem alespoň 30 minut přestávky.",
    invalidTime: "Konec musí být po začátku.",
    invalidBreak: "Zkontrolujte délku přestávky.",
    missingFields: "Vyberte pracovníka, datum, začátek a konec.",
    back: "← Zpět",
    title: "Pracovní hodiny",
    totalRoom: "Celkem hodin v této místnosti",
    totalSite: "Celkem hodin na stavbě",
    totalHours: "Celkem hodin",
    entriesCount: "Počet záznamů",
    noWorkers: "Žádní pracovníci",
    workDay: "Pracovní den",
    vacation: "Dovolená",
    sickLeave: "Nemocenská",
    holiday: "Svátek",
    start: "Začátek",
    end: "Konec",
    noBreak: "Bez přestávky",
    breakLabel: "Přestávka",
    descriptionPlaceholder:
      "Popis práce, např. obklady WC, příprava podkladu, silikonování...",
    currentEntry: "Aktuální záznam",
    save: "Uložit",
    recordedHours: "Zadané hodiny",
    noHours: "Zatím nejsou zadány žádné hodiny.",
    date: "Datum",
    type: "Typ",
    description: "Popis práce",
    total: "Celkem",
    delete: "Smazat",
    selectWorker: "Vyberte pracovníka",
    loadError: "CHYBA PŘI NAČÍTÁNÍ HODIN",
    saveError: "CHYBA PŘI UKLÁDÁNÍ HODIN",
    deleteConfirm: "Opravdu chcete tento záznam smazat?",
    deleteError: "CHYBA PŘI MAZÁNÍ HODIN",
    language: "Jazyk",
  },
  en: {
    overlapError: "Working hours overlap with an existing entry. Correct the start or end time.",
    breakRequired: "Enter at least 30 minutes of breaks in total for this workday.",
    invalidTime: "The end time must be after the start time.",
    invalidBreak: "Check the break duration.",
    missingFields: "Select a worker, date, start and end time.",
    back: "← Back",
    title: "Working hours",
    totalRoom: "Total hours in this room",
    totalSite: "Total hours on the construction site",
    totalHours: "Total hours",
    entriesCount: "Number of entries",
    noWorkers: "No workers",
    workDay: "Work day",
    vacation: "Vacation",
    sickLeave: "Sick leave",
    holiday: "Public holiday",
    start: "Start",
    end: "End",
    noBreak: "No break",
    breakLabel: "Break",
    descriptionPlaceholder:
      "Work description, e.g. WC tiles, surface preparation, silicone work...",
    currentEntry: "Current entry",
    save: "Save",
    recordedHours: "Recorded hours",
    noHours: "No hours recorded yet.",
    date: "Date",
    type: "Type",
    description: "Work description",
    total: "Total",
    delete: "Delete",
    selectWorker: "Select worker",
    loadError: "ERROR LOADING HOURS",
    saveError: "ERROR SAVING HOURS",
    deleteConfirm: "Do you really want to delete this entry?",
    deleteError: "ERROR DELETING HOURS",
    language: "Language",
  },
};

const materialReminderTranslations: Record<AppLanguage, { question: string; enter: string; entered: string; none: string }> = {
  de: { question: "Hast du das gesamte verbrauchte Material erfasst?", enter: "MATERIAL ERFASSEN", entered: "MATERIAL BEREITS ERFASST", none: "KEIN MATERIAL" },
  ba: { question: "Da li ste unijeli sav potrošeni materijal?", enter: "UNESI MATERIJAL", entered: "UNIO SAM MATERIJAL", none: "NEMA MATERIJALA" },
  uz: { question: "Ishlatilgan barcha materiallarni kiritdingizmi?", enter: "MATERIAL KIRITISH", entered: "MATERIALNI KIRITDIM", none: "MATERIAL ISHLATILMADI" },
  cz: { question: "Zadali jste veškerý spotřebovaný materiál?", enter: "ZADAT MATERIÁL", entered: "MATERIÁL JSEM ZADAL", none: "ŽÁDNÝ MATERIÁL" },
  en: { question: "Have you entered all the materials used?", enter: "ENTER MATERIAL", entered: "I HAVE ENTERED MATERIAL", none: "NO MATERIAL" },
};

const materialReminderText: Record<AppLanguage, {question: string; enter: string; entered: string; none: string}> = {
  "de": {
    "question": "Hast du das gesamte verbrauchte Material erfasst?",
    "enter": "MATERIAL ERFASSEN",
    "entered": "MATERIAL BEREITS ERFASST",
    "none": "KEIN MATERIAL"
  },
  "ba": {
    "question": "Da li ste unijeli sav potrošeni materijal?",
    "enter": "UNESI MATERIJAL",
    "entered": "UNIO SAM MATERIJAL",
    "none": "NEMA MATERIJALA"
  },
  "uz": {
    "question": "Ishlatilgan barcha materiallarni kiritdingizmi?",
    "enter": "MATERIAL KIRITISH",
    "entered": "MATERIALNI KIRITDIM",
    "none": "MATERIAL ISHLATILMADI"
  },
  "cz": {
    "question": "Zadali jste veškerý spotřebovaný materiál?",
    "enter": "ZADAT MATERIÁL",
    "entered": "MATERIÁL JSEM ZADAL",
    "none": "ŽÁDNÝ MATERIÁL"
  },
  "en": {
    "question": "Have you entered all the materials used?",
    "enter": "ENTER MATERIAL",
    "entered": "I HAVE ENTERED MATERIAL",
    "none": "NO MATERIAL"
  }
};

const productivityCheckText: Record<AppLanguage, {hours: string; difference: string; correct: string; accept: string; error: string}> = {
  "de": {
    "hours": "Produktivität (h)",
    "difference": "Abweichung (h)",
    "correct": "Produktivität korrigieren",
    "accept": "Abweichung akzeptieren",
    "error": "Produktivitätsdaten konnten nicht geprüft werden."
  },
  "ba": {
    "hours": "Produktivnost (h)",
    "difference": "Razlika (h)",
    "correct": "Ispravi produktivnost",
    "accept": "Prihvatam razliku",
    "error": "Nije moguće provjeriti produktivnost."
  },
  "uz": {
    "hours": "Unumdorlik (soat)",
    "difference": "Farq (soat)",
    "correct": "Unumdorlikni tuzatish",
    "accept": "Farqni qabul qilaman",
    "error": "Unumdorlikni tekshirib bo‘lmadi."
  },
  "cz": {
    "hours": "Produktivita (h)",
    "difference": "Rozdíl (h)",
    "correct": "Opravit produktivitu",
    "accept": "Přijímám rozdíl",
    "error": "Produktivitu se nepodařilo ověřit."
  },
  "en": {
    "hours": "Productivity (h)",
    "difference": "Difference (h)",
    "correct": "Correct productivity",
    "accept": "Accept difference",
    "error": "Could not check productivity."
  }
};

export default function SatiPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const baustelleId = String(params.id);
  const roomId = searchParams.get("roomId");

  const [lang, setLang] = useState<AppLanguage>("de");
  const [workers, setWorkers] = useState<any[]>([]);
  const [radnik, setRadnik] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const [datum, setDatum] = useState(new Date().toISOString().split("T")[0]);
  const [tipUnosa, setTipUnosa] = useState("RAD");

  const [pocetak, setPocetak] = useState("06:30");
  const [kraj, setKraj] = useState("15:30");
  const [pauza, setPauza] = useState("0.5");

  const [sati, setSati] = useState<any[]>([]);
  const [showMaterialReminder, setShowMaterialReminder] = useState(false);
  const [productivityHours, setProductivityHours] = useState<number | null>(null);
  const [showDifferencePrompt, setShowDifferencePrompt] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [savedHourId, setSavedHourId] = useState<number | null>(null);
  const [savingMaterialResponse, setSavingMaterialResponse] = useState(false);

  const t = translations[lang];
  const materialText = materialReminderTranslations[lang];

  const vremenaPocetak: string[] = [];
  const vremenaKraj: string[] = [];

  for (let h = 6; h <= 19; h++) {
    vremenaPocetak.push(`${String(h).padStart(2, "0")}:00`);
    vremenaPocetak.push(`${String(h).padStart(2, "0")}:30`);
  }

  for (let h = 20; h >= 8; h--) {
    vremenaKraj.push(`${String(h).padStart(2, "0")}:00`);
    vremenaKraj.push(`${String(h).padStart(2, "0")}:30`);
  }

  function changeLanguage(next: AppLanguage) {
    setLang(next);
    saveAppLanguage(next);
  }


  function timeToNumber(time: string) {
    const [h, m] = time.split(":").map(Number);
    return h + m / 60;
  }

  function calcHours() {
    // Godišnji / Urlaub / Vacation / Dovolená uvijek je 8.0 h po danu.
    if (tipUnosa === "GODISNJI") return 8;

    // Bolovanje i praznik ostaju prema postojećoj dnevnoj normi aplikacije.
    if (tipUnosa !== "RAD") return 8.5;

    const total = timeToNumber(kraj) - timeToNumber(pocetak) - Number(pauza);

    if (total < 0) return 0;

    return Number(total.toFixed(2));
  }

  function typeLabel(type: string) {
    if (type === "GODISNJI" || type === "GODIŠNJI") return t.vacation;
    if (type === "BOLOVANJE") return t.sickLeave;
    if (type === "PRAZNIK") return t.holiday;
    return t.workDay;
  }

  const vacationDaysInSummary = new Set<string>();
  const ukupnoSatiProstorije = sati.reduce((total, row) => {
    const type = String(row.tip_unosa || "").toUpperCase();
    const isVacation = type === "GODISNJI" || type === "GODIŠNJI";

    if (isVacation) {
      const key = `${row.radnik || ""}__${row.datum || ""}`;

      // Stari dupli godišnji zapisi za isti dan računaju se samo jednom.
      if (vacationDaysInSummary.has(key)) return total;

      vacationDaysInSummary.add(key);
      return total + 8;
    }

    return total + Number(row.sati ?? row.ukupno_sati ?? 0);
  }, 0);

  async function loadWorkers() {
    const loggedName =
      localStorage.getItem("worker_name") ||
      localStorage.getItem("worker_ime") ||
      localStorage.getItem("worker") ||
      localStorage.getItem("radnik") ||
      localStorage.getItem("ime") ||
      localStorage.getItem("username") ||
      "";

    const loggedRole = localStorage.getItem("worker_role") || "worker";
    setIsAdmin(loggedRole !== "worker");

    if (loggedRole === "worker") {
      setWorkers([{ id: loggedName || "worker", name: loggedName }]);
      setRadnik(loggedName);
      return;
    }

    const { data, error } = await supabase
      .from("workers")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      setWorkers([{ id: loggedName || "worker", name: loggedName }]);
      setRadnik(loggedName);
      return;
    }

    const formattedWorkers = (data || []).filter((w)=>!w.archived_at).map((w) => ({
      id: w.id,
      name: w.name || w.ime || w.radnik || "",
    }));

    setWorkers(formattedWorkers);

    if (formattedWorkers.length > 0 && !radnik) {
      setRadnik(formattedWorkers[0].name);
    }
  }

  async function loadHours() {
    let query = supabase
      .from("baustelle_hours")
      .select("*")
      .eq("baustelle_id", Number(baustelleId))
      .order("datum", { ascending: false });

    if (roomId) {
      query = query.eq("room_id", Number(roomId));
    }

    const { data, error } = await query;

    if (error) {
      alert(t.loadError);
      return;
    }

    setSati(data || []);
  }

  function localizedHoursError(message: string, fallback: string) {
    if (message.includes("WORK_TIME_FUTURE")) return ({ ba: "Radno vrijeme ne možeš upisati unaprijed.", de: "Du kannst Arbeitszeiten nicht im Voraus eintragen.", cz: "Pracovní dobu nelze zadávat předem.", uz: "Ish vaqtini oldindan kirita olmaysiz.", en: "You cannot enter working hours in advance." } as Record<string, string>)[lang] || "You cannot enter working hours in advance.";
    if (message.includes("WORK_TIME_OVERLAP")) return t.overlapError;
    if (message.includes("WORK_BREAK_REQUIRED")) return t.breakRequired;
    if (message.includes("Ende muss nach Beginn")) return t.invalidTime;
    if (message.includes("Ungültige Pause")) return t.invalidBreak;
    if (message.includes("Mitarbeiter, Datum, Beginn und Ende erforderlich")) return t.missingFields;
    return fallback;
  }

  async function readProductivityHours() {
    if (!roomId || !radnik || !datum) return null;
    const { data, error } = await supabase.from("produktivnost")
      .select("kolicina, jedinica").eq("baustelle_id", Number(baustelleId))
      .eq("room_id", Number(roomId)).eq("radnik", radnik).eq("datum", datum);
    if (error) throw error;
    return Number((data || []).reduce((sum, item) =>
      sum + (String(item.jedinica || "").toLowerCase() === "h" ? Number(item.kolicina || 0) : 0), 0).toFixed(2));
  }

  async function saveMaterialResponse(response: "enter" | "entered" | "none") {
    if (!savedHourId || savingMaterialResponse) return;
    setSavingMaterialResponse(true);
    const { error } = await supabase.from("baustelle_hours")
      .update({ material_response: response, material_response_at: new Date().toISOString() })
      .eq("id", savedHourId);
    setSavingMaterialResponse(false);
    if (error) { alert(t.saveError); return; }
    setShowMaterialReminder(false);
    setSavedHourId(null);
    if (response === "enter" && roomId) router.push(`/baustellen/${baustelleId}/prostorije/${roomId}/material`);
  }

  async function saveHours(acceptedDifference = false) {
    if (!radnik) {
      alert(t.selectWorker);
      return;
    }

    if (tipUnosa === "RAD") {
      const duration = timeToNumber(kraj) - timeToNumber(pocetak);
      if (!datum || !pocetak || !kraj) { alert(t.missingFields); return; }
      if (!Number.isFinite(duration) || duration <= 0) { alert(t.invalidTime); return; }
      if (!Number.isFinite(Number(pauza)) || Number(pauza) < 0 || Number(pauza) >= duration) { alert(t.invalidBreak); return; }
    }

    const ukupno = calcHours();
    let checkedProductivity: number | null = null;
    let acceptedActualDifference = false;
    if (roomId) {
      try {
        checkedProductivity = await readProductivityHours();
        const { data: existingHours, error: existingError } = await supabase.from("baustelle_hours")
          .select("sati, ukupno_sati").eq("baustelle_id", Number(baustelleId))
          .eq("room_id", Number(roomId)).eq("radnik", radnik).eq("datum", datum);
        if (existingError) throw existingError;
        const previousHours = (existingHours || []).reduce((sum, item) => sum + Number(item.sati ?? item.ukupno_sati ?? 0), 0);
        const difference = Number((previousHours + ukupno - (checkedProductivity ?? 0)).toFixed(2));
        setProductivityHours(checkedProductivity);
        if (checkedProductivity !== null && Math.abs(difference) > 0.01) {
          if (!acceptedDifference) { setShowDifferencePrompt(true); return; }
          acceptedActualDifference = true;
        }
      } catch {
        alert(productivityCheckText[lang].error);
        return;
      }
    }
    if (savingHours) return;
    setSavingHours(true);

    // Ne dopuštaj dupli godišnji za isti dan i istog radnika.
    if (tipUnosa === "GODISNJI") {
      const { data: existingVacation, error: vacationCheckError } = await supabase
        .from("baustelle_hours")
        .select("id")
        .eq("radnik", radnik)
        .eq("datum", datum)
        .or("tip_unosa.eq.GODISNJI,tip_unosa.eq.GODIŠNJI")
        .limit(1);

      if (vacationCheckError) {
        setSavingHours(false);
        alert(localizedHoursError(vacationCheckError.message, t.saveError));
        return;
      }

      if ((existingVacation || []).length > 0) {
        setSavingHours(false);
        await loadHours();
        return;
      }
    }

    const { data: inserted, error } = await saveHoursOnServer([
      {
        baustelle_id: Number(baustelleId),
        room_id: roomId ? Number(roomId) : null,
        radnik,
        datum,
        tip_unosa: tipUnosa,
        pocetak: tipUnosa === "RAD" ? pocetak : null,
        kraj: tipUnosa === "RAD" ? kraj : null,
        pauza: tipUnosa === "RAD" ? Number(pauza) : 0,
        ukupno_sati: ukupno,
        sati: ukupno,
        opis_posla: "",
        productivity_hours_at_save: checkedProductivity,
        productivity_difference_accepted: acceptedActualDifference,
        productivity_difference_accepted_at: acceptedActualDifference ? new Date().toISOString() : null,
      },
    ]);

    if (error) {
      setSavingHours(false);
      alert(localizedHoursError(error.message, t.saveError));
      return;
    }

    setSavingHours(false);
    setShowDifferencePrompt(false);
    setSavedHourId(inserted?.id ?? null);
    setShowMaterialReminder(Boolean(roomId && inserted?.id));

    await loadHours();
  }

  async function deleteHours(id: number) {
    const potvrda = confirm(t.deleteConfirm);
    if (!potvrda) return;

    const { error } = await supabase
      .from("baustelle_hours")
      .delete()
      .eq("id", id);

    if (error) {
      alert(t.deleteError);
      return;
    }

    await loadHours();
  }

  useEffect(() => {
    setLang(readAppLanguage("de"));
    loadWorkers();
    loadHours();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    setProductivityHours(null);
    if (roomId && radnik && datum) {
      readProductivityHours().then((value) => { if (active) setProductivityHours(value); })
        .catch(() => { if (active) setProductivityHours(null); });
    }
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, radnik, datum]);

  return (
    <main style={styles.page}>
      <div style={styles.topRow}>
        <button onClick={() => router.back()} style={styles.backButton}>
          {t.back}
        </button>


      </div>

      <h1 style={styles.title}>{t.title}</h1>

      <section style={styles.box}>
        {isAdmin && (
          <select value={radnik} onChange={(e) => setRadnik(e.target.value)} style={styles.input}>
            {workers.map((w) => <option key={w.id} value={w.name}>{w.name}</option>)}
          </select>
        )}
        <input
          type="date"
          value={datum}
          onChange={(e) => setDatum(e.target.value)}
          style={styles.input}
        />

        {tipUnosa === "RAD" && (
          <>
            <select
              value={pocetak}
              onChange={(e) => setPocetak(e.target.value)}
              style={styles.input}
            >
              {vremenaPocetak.map((v) => (
                <option key={v} value={v}>
                  {t.start}: {v}
                </option>
              ))}
            </select>

            <select
              value={kraj}
              onChange={(e) => setKraj(e.target.value)}
              style={styles.input}
            >
              {vremenaKraj.map((v) => (
                <option key={v} value={v}>
                  {t.end}: {v}
                </option>
              ))}
            </select>

            <select
              value={pauza}
              onChange={(e) => setPauza(e.target.value)}
              style={styles.input}
            >
              <option value="0">{t.noBreak}</option>
              <option value="0.5">{t.breakLabel}: 0.5h</option>
              <option value="1">{t.breakLabel}: 1h</option>
              <option value="1.5">{t.breakLabel}: 1.5h</option>
              <option value="2">{t.breakLabel}: 2h</option>
              <option value="2.5">{t.breakLabel}: 2.5h</option>
            </select>
          </>
        )}

        <div style={styles.totalBox}>
          <div>
            {t.currentEntry}: {calcHours()}h
          </div>
        </div>

        {roomId && productivityHours !== null && (
          <div style={{marginBottom: "15px", color: "#ddd"}}>
            <div>{productivityCheckText[lang].hours}: {productivityHours.toFixed(2)} h</div>
            <div>{productivityCheckText[lang].difference}: {(calcHours() - productivityHours).toFixed(2)} h</div>
          </div>
        )}
        <button onClick={() => void saveHours()} disabled={savingHours} style={styles.saveButton}>
          {t.save}
        </button>
      </section>

      {showDifferencePrompt && roomId && productivityHours !== null && (
        <div role="dialog" aria-modal="true" aria-label={productivityCheckText[lang].difference} style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <div>{t.currentEntry}: {calcHours().toFixed(2)} h</div>
            <div>{productivityCheckText[lang].hours}: {productivityHours.toFixed(2)} h</div>
            <div>{productivityCheckText[lang].difference}: {(calcHours() - productivityHours).toFixed(2)} h</div>
            <button style={styles.saveButton} onClick={() => router.push(`/baustellen/${baustelleId}/prostorije/${roomId}/produktivnost?datum=${encodeURIComponent(datum)}`)}>{productivityCheckText[lang].correct}</button>
            <button style={styles.modalButton} disabled={savingHours} onClick={() => void saveHours(true)}>{productivityCheckText[lang].accept}</button>
          </div>
        </div>
      )}

      {showMaterialReminder && roomId && (
        <div role="dialog" aria-modal="true" aria-label={materialReminderText[lang].question} style={styles.modalOverlay}>
          <div style={styles.modalCard}>
            <h2>{materialReminderText[lang].question}</h2>
            <button style={styles.saveButton} disabled={savingMaterialResponse} onClick={() => void saveMaterialResponse("enter")}>{materialReminderText[lang].enter}</button>
            <button style={styles.modalButton} disabled={savingMaterialResponse} onClick={() => void saveMaterialResponse("entered")}>{materialReminderText[lang].entered}</button>
            <button style={styles.modalButton} disabled={savingMaterialResponse} onClick={() => void saveMaterialResponse("none")}>{materialReminderText[lang].none}</button>
          </div>
        </div>
      )}

      <section style={styles.box}>
        <h2>{t.recordedHours}</h2>

        {sati.length === 0 && <p style={styles.emptyText}>{t.noHours}</p>}

        {sati.map((s) => {
          const isVacation =
            String(s.tip_unosa || "").toUpperCase() === "GODISNJI" ||
            String(s.tip_unosa || "").toUpperCase() === "GODIŠNJI";
          const displayHours = isVacation ? 8 : s.ukupno_sati ?? s.sati;

          return (
            <div key={s.id} style={styles.card}>
              <strong>{s.radnik}</strong>

              <div>
                {t.date}: {s.datum}
              </div>
              <div>
                {t.type}: {typeLabel(s.tip_unosa)}
              </div>

              {s.tip_unosa === "RAD" && (
                <div>
                  {s.pocetak} - {s.kraj} |{" "}
                  {Number(s.pauza) === 0
                    ? t.noBreak
                    : `${t.breakLabel}: ${s.pauza}h`}
                </div>
              )}

              {s.opis_posla && (
                <div>
                  {t.description}: {s.opis_posla}
                </div>
              )}

              <div>
                {t.total}: {displayHours}h
              </div>

              <button
                onClick={() => deleteHours(s.id)}
                style={styles.deleteButton}
              >
                {t.delete}
              </button>
            </div>
          );
        })}
      </section>
    </main>
  );
}

const styles: any = {
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.82)", display: "flex", justifyContent: "center", alignItems: "center", padding: "20px", zIndex: 1000 },
  modalCard: { background: "#151515", border: "1px solid #444", borderRadius: "16px", padding: "24px", width: "100%", maxWidth: "400px", display: "grid", gap: "14px" },
  modalButton: { background: "#333", color: "white", border: "1px solid #555", borderRadius: "10px", padding: "15px", fontWeight: "bold", cursor: "pointer" },
  page: {
    background: "#000",
    minHeight: "100vh",
    color: "white",
    padding: "30px",
  },
  topRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "20px",
  },
  backButton: {
    background: "none",
    border: "none",
    color: "#3b82f6",
    cursor: "pointer",
    fontWeight: "bold",
    padding: 0,
  },
  languageWrap: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    flexWrap: "wrap",
  },
  languageButton: {
    background: "#222",
    color: "white",
    border: "1px solid #333",
    borderRadius: "8px",
    padding: "8px 10px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  languageButtonActive: {
    background: "#f97316",
    border: "1px solid #f97316",
  },
  title: {
    fontSize: "16px",
    marginBottom: "16px",
  },
  summaryBox: {
    background: "#111",
    padding: "22px",
    borderRadius: "20px",
    marginBottom: "30px",
    border: "1px solid #222",
  },
  summaryTitle: {
    marginTop: 0,
    marginBottom: "20px",
    color: "#60a5fa",
  },
  summaryGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "18px",
  },
  summaryLabel: {
    color: "#aaa",
    marginBottom: "8px",
  },
  summaryNumber: {
    fontSize: "32px",
    fontWeight: "bold",
  },
  box: {
    background: "#111",
    padding: "20px",
    borderRadius: "20px",
    marginBottom: "30px",
  },
  input: {
    width: "100%",
    padding: "15px",
    marginBottom: "15px",
    background: "#222",
    color: "white",
    border: "none",
    borderRadius: "10px",
    fontSize: "16px",
  },
  textarea: {
    width: "100%",
    minHeight: "120px",
    padding: "15px",
    marginBottom: "15px",
    background: "#222",
    color: "white",
    border: "none",
    borderRadius: "10px",
    fontSize: "16px",
    resize: "vertical",
  },
  totalBox: {
    background: "#1f1f1f",
    padding: "18px",
    borderRadius: "12px",
    fontSize: "22px",
    fontWeight: "bold",
    marginBottom: "15px",
  },
  saveButton: {
    background: "#16a34a",
    color: "white",
    border: "none",
    padding: "15px 25px",
    borderRadius: "10px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  emptyText: {
    color: "#999",
  },
  card: {
    background: "#222",
    padding: "18px",
    borderRadius: "14px",
    marginTop: "15px",
    display: "grid",
    gap: "8px",
  },
  deleteButton: {
    background: "#dc2626",
    color: "white",
    border: "none",
    padding: "10px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "bold",
    width: "120px",
  },
};
