"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

const translations: any = {
  de: {
    back: "Zurück zu Baustellen",
    loading: "Wird geladen...",
    location: "Ort",
    status: "Status",
    active: "Aktiv",

    addedRooms: "Hinzugefügte Räume",
    addRooms: "Räume hinzufügen",

    groupProductivity: "Produktivität – Gruppeneingabe",

    overview: "Übersicht",
    arbeitsinfo: "Arbeitsinfo",
    regiebericht: "Regietagesbericht",

    closeSite: "Baustelle abschließen",
    deleteSite: "Baustelle löschen",

    googleLocation: "Google Standort",
    openGoogle: "Auf Google Maps öffnen",

    visualization3d: "3D Visualisierung",
    openVisualization3d: "3D Ansicht öffnen",

    bauDocumentation: "Bau-Dokumentation",
    openBauDocumentation: "Tagesberichte, Fotos und Pläne",
    aiOffer: "KI – Angebot umwandeln",
    aiOfferDescription: "Angebot per AI auswerten",

    siteInfo: "Informationen zur Baustelle",
    addInfo: "Information hinzufügen",

    close: "Schließen",
    save: "Speichern",
    edit: "Bearbeiten",
    delete: "Löschen",

    value: "Information / Text",
    emptyInfo: "Noch keine Informationen eingetragen.",

    ansprechpartner: "Bauleiter / Ansprechpartner",
    zugang: "Zugang / Türnummer",
    parking: "Parking",
    schluessel: "Schlüssel",
    wc: "WC",
    strom: "Strom",
    wasser: "Wasser",
    lift: "Lift",
    arbeitszeit: "Arbeitszeit",
    telefone: "Wichtige Telefonnummern",
    notizen: "Zusätzliche Hinweise",

    noRooms: "Keine Räume vorhanden.",
    room: "Raum",

    noGoogle: "Keine Google Maps Adresse eingetragen.",
    no3d: "Keine 3D Visualisierung eingetragen.",

    deleteInfoConfirm: "Information wirklich löschen?",

    archiveConfirm:
      "Möchten Sie diese Baustelle wirklich abschließen und ins Archiv verschieben?",

    hasEntriesNoAdmin:
      "Diese Baustelle hat Einträge. Nur Admin kann eine Baustelle mit bestehenden Einträgen löschen.",

    deleteWithEntries:
      "Diese Baustelle hat Einträge. Möchte der Admin diese Baustelle wirklich dauerhaft löschen?",

    deleteEmpty:
      "Möchten Sie diese leere Baustelle wirklich löschen?",

    errorLoadSite: "Fehler beim Laden der Baustelle",
    errorLoadRooms: "Fehler beim Laden der Räume",
    errorLoadInfo: "Fehler beim Laden der Baustelle-Info",
    errorSave: "Fehler beim Speichern",
    errorDelete: "Fehler beim Löschen",
    errorArchive: "Fehler beim Archivieren",
  },

  ba: {
    back: "Nazad na Baustelle",
    loading: "Učitavanje...",
    location: "Lokacija",
    status: "Status",
    active: "Aktiv",

    addedRooms: "Dodane prostorije",
    addRooms: "Dodaj prostorije",

    groupProductivity: "Produktivnost – grupni unos",

    overview: "Pregled",
    arbeitsinfo: "Arbeitsinfo",
    regiebericht: "Regietagesbericht",

    closeSite: "Zatvori Baustelle",
    deleteSite: "Obriši Baustelle",

    googleLocation: "Google lokacija",
    openGoogle: "Otvori na Google Maps",

    visualization3d: "3D Vizualizacija",
    openVisualization3d: "Otvori 3D prikaz",

    bauDocumentation: "Bau-Dokumentation",
    openBauDocumentation: "Dnevni izvještaji, slike i planovi",
    aiOffer: "AI – Pretvori ponudu",
    aiOfferDescription: "Ponuda u plan radova",

    siteInfo: "Informacije o Baustelle",
    addInfo: "Dodaj informaciju",

    close: "Zatvori",
    save: "Sačuvaj",
    edit: "Uredi",
    delete: "Obriši",

    value: "Informacija / tekst",
    emptyInfo: "Još nema dodanih informacija.",

    ansprechpartner: "Bauleiter / Ansprechpartner",
    zugang: "Zugang / broj vrata",
    parking: "Parking",
    schluessel: "Ključevi",
    wc: "WC",
    strom: "Struja",
    wasser: "Voda",
    lift: "Lift",
    arbeitszeit: "Radno vrijeme objekta",
    telefone: "Važni telefoni",
    notizen: "Dodatne napomene",

    noRooms: "Nema prostorija.",
    room: "Prostorija",

    noGoogle: "Google Maps adresa nije unesena.",
    no3d: "3D vizualizacija nije unesena.",

    deleteInfoConfirm:
      "Da li stvarno želiš obrisati informaciju?",

    archiveConfirm:
      "Da li stvarno želiš zatvoriti ovu Baustelle i premjestiti je u arhivu?",

    hasEntriesNoAdmin:
      "Ova Baustelle ima unose. Samo admin može obrisati Baustelle koja već ima unose.",

    deleteWithEntries:
      "Ova Baustelle ima unose. Da li admin stvarno želi trajno obrisati ovu Baustelle?",

    deleteEmpty:
      "Da li stvarno želiš obrisati ovu praznu Baustelle?",

    errorLoadSite: "Greška pri učitavanju Baustelle",
    errorLoadRooms: "Greška pri učitavanju prostorija",
    errorLoadInfo: "Greška pri učitavanju informacija",
    errorSave: "Greška pri čuvanju",
    errorDelete: "Greška pri brisanju",
    errorArchive: "Greška pri arhiviranju",
  },

  en: {
    back: "Back to Sites",
    loading: "Loading...",
    location: "Location",
    status: "Status",
    active: "Active",

    addedRooms: "Added rooms",
    addRooms: "Add rooms",

    groupProductivity: "Productivity – group input",

    overview: "Overview",
    arbeitsinfo: "Work info",
    regiebericht: "Regie daily report",

    closeSite: "Close Site",
    deleteSite: "Delete Site",

    googleLocation: "Google location",
    openGoogle: "Open in Google Maps",

    visualization3d: "3D Visualization",
    openVisualization3d: "Open 3D view",

    bauDocumentation: "Construction documentation",
    openBauDocumentation: "Daily reports, photos and plans",
    aiOffer: "AI – Convert offer",
    aiOfferDescription: "Offer to work plan",

    siteInfo: "Site information",
    addInfo: "Add information",

    close: "Close",
    save: "Save",
    edit: "Edit",
    delete: "Delete",

    value: "Information / text",
    emptyInfo: "No information added yet.",

    ansprechpartner: "Site manager / contact person",
    zugang: "Access / door number",
    parking: "Parking",
    schluessel: "Keys",
    wc: "WC",
    strom: "Electricity",
    wasser: "Water",
    lift: "Lift",
    arbeitszeit: "Working hours",
    telefone: "Important phone numbers",
    notizen: "Additional notes",

    noRooms: "No rooms available.",
    room: "Room",

    noGoogle: "No Google Maps address has been entered.",
    no3d: "No 3D visualization has been entered.",

    deleteInfoConfirm:
      "Do you really want to delete this information?",

    archiveConfirm:
      "Do you really want to close this site and move it to the archive?",

    hasEntriesNoAdmin:
      "This site has entries. Only an admin can delete a site with existing entries.",

    deleteWithEntries:
      "This site has entries. Does the admin really want to delete this site permanently?",

    deleteEmpty:
      "Do you really want to delete this empty site?",

    errorLoadSite: "Error loading site",
    errorLoadRooms: "Error loading rooms",
    errorLoadInfo: "Error loading site information",
    errorSave: "Error saving",
    errorDelete: "Error deleting",
    errorArchive: "Error archiving",
  },

  uz: {
    back: "Obyektlarga qaytish",
    loading: "Yuklanmoqda...",
    location: "Manzil",
    status: "Holat",
    active: "Faol",

    addedRooms: "Qo‘shilgan xonalar",
    addRooms: "Xona qo‘shish",

    groupProductivity: "Unumdorlik – guruhli kiritish",

    overview: "Ko‘rinish",
    arbeitsinfo: "Ish ma’lumoti",
    regiebericht: "Regie hisoboti",

    closeSite: "Obyektni yopish",
    deleteSite: "Obyektni o‘chirish",

    googleLocation: "Google manzil",
    openGoogle: "Google Maps’da ochish",

    visualization3d: "3D vizualizatsiya",
    openVisualization3d: "3D ko‘rinishni ochish",

    bauDocumentation: "Qurilish hujjatlari",
    openBauDocumentation: "Kunlik hisobotlar, rasmlar va rejalar",
    aiOffer: "AI – Taklifni aylantirish",
    aiOfferDescription: "Taklifdan ish rejasi",

    siteInfo: "Obyekt ma’lumoti",
    addInfo: "Ma’lumot qo‘shish",

    close: "Yopish",
    save: "Saqlash",
    edit: "Tahrirlash",
    delete: "O‘chirish",

    value: "Ma’lumot / matn",
    emptyInfo: "Hali ma’lumot qo‘shilmagan.",

    ansprechpartner: "Bauleiter / mas’ul shaxs",
    zugang: "Kirish / eshik raqami",
    parking: "Parking",
    schluessel: "Kalitlar",
    wc: "WC",
    strom: "Elektr",
    wasser: "Suv",
    lift: "Lift",
    arbeitszeit: "Ish vaqti",
    telefone: "Muhim telefonlar",
    notizen: "Qo‘shimcha eslatmalar",

    noRooms: "Xonalar yo‘q.",
    room: "Xona",

    noGoogle: "Google Maps manzili kiritilmagan.",
    no3d: "3D vizualizatsiya kiritilmagan.",

    deleteInfoConfirm:
      "Bu ma’lumotni o‘chirmoqchimisiz?",

    archiveConfirm:
      "Bu obyektni yopib, arxivga ko‘chirmoqchimisiz?",

    hasEntriesNoAdmin:
      "Bu obyektga ma’lumotlar kiritilgan. Faqat admin bunday obyektni o‘chira oladi.",

    deleteWithEntries:
      "Bu obyektga ma’lumotlar kiritilgan. Admin uni butunlay o‘chirmoqchimi?",

    deleteEmpty:
      "Bu bo‘sh obyektni o‘chirmoqchimisiz?",

    errorLoadSite: "Obyektni yuklashda xato",
    errorLoadRooms: "Xonalarni yuklashda xato",
    errorLoadInfo: "Obyekt ma’lumotini yuklashda xato",
    errorSave: "Saqlashda xato",
    errorDelete: "O‘chirishda xato",
    errorArchive: "Arxivlashda xato",
  },

  cz: {
    back: "Zpět na stavby",
    loading: "Načítání...",
    location: "Místo",
    status: "Stav",
    active: "Aktivní",

    addedRooms: "Přidané místnosti",
    addRooms: "Přidat místnosti",

    groupProductivity: "Produktivita – skupinový zápis",

    overview: "Přehled",
    arbeitsinfo: "Pracovní informace",
    regiebericht: "Denní Regie report",

    closeSite: "Uzavřít stavbu",
    deleteSite: "Smazat stavbu",

    googleLocation: "Google poloha",
    openGoogle: "Otevřít v Google Maps",

    visualization3d: "3D vizualizace",
    openVisualization3d: "Otevřít 3D náhled",

    bauDocumentation: "Stavební dokumentace",
    openBauDocumentation: "Denní zprávy, fotografie a plány",
    aiOffer: "AI – Převést nabídku",
    aiOfferDescription: "Z nabídky vytvořit plán",

    siteInfo: "Informace o stavbě",
    addInfo: "Přidat informaci",

    close: "Zavřít",
    save: "Uložit",
    edit: "Upravit",
    delete: "Smazat",

    value: "Informace / text",
    emptyInfo: "Zatím nebyly přidány žádné informace.",

    ansprechpartner: "Stavbyvedoucí / kontaktní osoba",
    zugang: "Přístup / číslo dveří",
    parking: "Parkování",
    schluessel: "Klíče",
    wc: "WC",
    strom: "Elektřina",
    wasser: "Voda",
    lift: "Výtah",
    arbeitszeit: "Pracovní doba",
    telefone: "Důležitá telefonní čísla",
    notizen: "Další poznámky",

    noRooms: "Nejsou žádné místnosti.",
    room: "Místnost",

    noGoogle: "Není zadána žádná adresa Google Maps.",
    no3d: "Není zadána žádná 3D vizualizace.",

    deleteInfoConfirm:
      "Opravdu chcete tuto informaci smazat?",

    archiveConfirm:
      "Opravdu chcete tuto stavbu uzavřít a přesunout do archivu?",

    hasEntriesNoAdmin:
      "Tato stavba obsahuje záznamy. Stavbu s existujícími záznamy může smazat pouze admin.",

    deleteWithEntries:
      "Tato stavba obsahuje záznamy. Opravdu ji chce admin trvale smazat?",

    deleteEmpty:
      "Opravdu chcete tuto prázdnou stavbu smazat?",

    errorLoadSite: "Chyba při načítání stavby",
    errorLoadRooms: "Chyba při načítání místností",
    errorLoadInfo: "Chyba při načítání informací o stavbě",
    errorSave: "Chyba při ukládání",
    errorDelete: "Chyba při mazání",
    errorArchive: "Chyba při archivaci",
  },
};

const infoFields = [
  { key: "ansprechpartner", icon: "👷" },
  { key: "zugang", icon: "🚪" },
  { key: "parking", icon: "🚗" },
  { key: "schluessel", icon: "🔑" },
  { key: "wc", icon: "🚾" },
  { key: "strom", icon: "⚡" },
  { key: "wasser", icon: "💧" },
  { key: "lift", icon: "🛗" },
  { key: "arbeitszeit", icon: "⏰" },
  { key: "telefone", icon: "📞" },
  { key: "notizen", icon: "📝" },
];

function googleMapsLink(input: string): string {
  const value = input.trim();
  if (!value) return "";
  try {
    const url = new URL(/^(www\.|maps\.app\.goo\.gl\/|goo\.gl\/|maps\.google\.|google\.com\/)/i.test(value) ? "https://" + value : value);
    const host = url.hostname.toLowerCase();
    if (["https:", "http:"].includes(url.protocol) &&
        (host === "maps.app.goo.gl" || (host === "goo.gl" && url.pathname.startsWith("/maps")) ||
         (["google.com", "www.google.com", "google.at", "www.google.at"].includes(host) && url.pathname.startsWith("/maps")) ||
         ["maps.google.com", "maps.google.at"].includes(host))) return url.href;
  } catch {}
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(value);
}

const emptyInfoData: any = {
  google_maps: "",
  visualization_3d: "",
  ansprechpartner: "",
  zugang: "",
  parking: "",
  schluessel: "",
  wc: "",
  strom: "",
  wasser: "",
  lift: "",
  arbeitszeit: "",
  telefone: "",
  notizen: "",
};

export default function BaustelleDetailPage() {
  const params = useParams();
  const router = useRouter();

  const baustelleId = String(params.id);

  const [baustelle, setBaustelle] = useState<any>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [info, setInfo] = useState<any>(emptyInfoData);

  const [workerRole, setWorkerRole] = useState("");
  const [verifiedAdmin, setVerifiedAdmin] = useState(false);
  const [billingMode, setBillingMode] = useState<"unknown" | "m2" | "position">("unknown");
  const [billingReady, setBillingReady] = useState(false);
  const [billingMessage, setBillingMessage] = useState("");
  const [billingSaving, setBillingSaving] = useState(false);
  const [lang, setLang] = useState("de");
  const [loading, setLoading] = useState(true);

  const [showInfoForm, setShowInfoForm] = useState(false);
  const [infoField, setInfoField] = useState("google_maps");
  const [infoValue, setInfoValue] = useState("");
  const [editingField, setEditingField] = useState("");

  const t = translations[lang] || translations.de;

  // ADMIN PROVJERA
  const isAdmin = verifiedAdmin;

  useEffect(() => {
    const role =
      localStorage.getItem("worker_role") || "worker";

    const savedLang =
      localStorage.getItem("lang") || "de";

    setWorkerRole(role);
    setLang(savedLang);

    loadAll();
    void fetch("/api/auth/login", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(data => setVerifiedAdmin(data?.user?.role === "admin")).catch(() => setVerifiedAdmin(false));
  }, []);

  useEffect(() => {
    if (!/^\\d+$/.test(baustelleId)) return;
    void fetch(`/api/poslovodja/billing?siteId=${encodeURIComponent(baustelleId)}`, { cache: "no-store" }).then(async r => r.ok ? r.json() : null).then(data => { setBillingMode(data?.mode === "m2" || data?.mode === "position" ? data.mode : "unknown"); setBillingReady(data?.ready === true); }).catch(() => setBillingReady(false));
  }, [baustelleId]);

  async function saveBillingMode(mode: "m2" | "position") {
    if (!verifiedAdmin || billingSaving || !billingReady) return;
    setBillingSaving(true); setBillingMessage("");
    try {
      const response = await fetch("/api/poslovodja/billing", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ siteId: baustelleId, mode }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Spremanje nije uspjelo");
      setBillingMode(data.mode); setBillingMessage(lang === "de" ? "Gespeichert." : "Spremljeno.");
    } catch (error) { setBillingMessage(error instanceof Error ? error.message : "Greška pri spremanju"); }
    finally { setBillingSaving(false); }
  }

  function playNotificationSound() {
    const audio =
      new Audio("/sounds/notification.mp3");

    audio.volume = 1;

    audio.play().catch(() => {});
  }

  async function loadAll() {
    setLoading(true);

    await loadBaustelle();
    await loadRooms();
    await loadInfo();

    setLoading(false);
  }

  async function loadBaustelle() {
    const { data, error } = await supabase
      .from("baustellen")
      .select("*")
      .eq("id", baustelleId)
      .single();

    if (error) {
      alert(
        t.errorLoadSite +
          ": " +
          error.message
      );

      return;
    }

    setBaustelle(data);
  }

  async function loadRooms() {
    const { data, error } = await supabase
      .from("prostorije")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", {
        ascending: true,
      });

    if (error) {
      alert(
        t.errorLoadRooms +
          ": " +
          error.message
      );

      return;
    }

    setRooms(data || []);
  }

  async function loadInfo() {
    const { data, error } = await supabase
      .from("baustelle_info")
      .select("*")
      .eq(
        "baustelle_id",
        Number(baustelleId)
      );

    if (error) {
      alert(
        t.errorLoadInfo +
          ": " +
          error.message
      );

      return;
    }

    const nextInfo = {
      ...emptyInfoData,
    };

    (data || []).forEach(
      (row: any) => {
        if (row.type === "google_maps") {
          nextInfo.google_maps =
            row.google_maps_url ||
            row.note_bs ||
            row.note_de ||
            "";
        } else if (
          row.type ===
          "visualization_3d"
        ) {
          nextInfo.visualization_3d =
            row.visualization_url ||
            row.google_maps_url ||
            row.note_bs ||
            "";
        } else if (row.type) {
          nextInfo[row.type] =
            row.note_bs ||
            row.note_de ||
            row.note_en ||
            row.note_uz ||
            row.google_maps_url ||
            "";
        }
      }
    );

    setInfo(nextInfo);
  }

  function startAddInfo() {
    setEditingField("");
    setInfoField("google_maps");
    setInfoValue("");
    setShowInfoForm(true);
  }

  function startEditInfo(
    field: string
  ) {
    setEditingField(field);
    setInfoField(field);

    setInfoValue(
      info[field] || ""
    );

    setShowInfoForm(true);
  }

  function getInfoLabel(
    field: string
  ) {
    if (
      field === "google_maps"
    ) {
      return t.googleLocation;
    }

    if (
      field ===
      "visualization_3d"
    ) {
      return t.visualization3d;
    }

    return t[field] || field;
  }

  function buildInfoPayload(
    field: string,
    value: string
  ) {
    const labelDe =
      field === "google_maps"
        ? translations.de
            .googleLocation
        : field ===
          "visualization_3d"
        ? translations.de
            .visualization3d
        : translations.de[field] ||
          field;

    const labelBs =
      field === "google_maps"
        ? translations.ba
            .googleLocation
        : field ===
          "visualization_3d"
        ? translations.ba
            .visualization3d
        : translations.ba[field] ||
          field;

    const labelUz =
      field === "google_maps"
        ? translations.uz
            .googleLocation
        : field ===
          "visualization_3d"
        ? translations.uz
            .visualization3d
        : translations.uz[field] ||
          field;

    const labelEn =
      field === "google_maps"
        ? translations.en
            .googleLocation
        : field ===
          "visualization_3d"
        ? translations.en
            .visualization3d
        : translations.en[field] ||
          field;

    return {
      baustelle_id:
        Number(baustelleId),

      room_id: null,

      type: field,

      title_de: labelDe,
      title_bs: labelBs,
      title_uz: labelUz,
      title_en: labelEn,

      note_de:
        field === "google_maps" ||
        field ===
          "visualization_3d"
          ? ""
          : value,

      note_bs:
        field === "google_maps" ||
        field ===
          "visualization_3d"
          ? ""
          : value,

      note_uz:
        field === "google_maps" ||
        field ===
          "visualization_3d"
          ? ""
          : value,

      note_en:
        field === "google_maps" ||
        field ===
          "visualization_3d"
          ? ""
          : value,

      google_maps_url:
        field === "google_maps"
          ? googleMapsLink(value)
          : "",

      visualization_url:
        field ===
        "visualization_3d"
          ? value
          : "",
    };
  }

  async function saveInfoField() {
    if (!infoValue.trim()) {
      alert(t.value);

      return;
    }

    await supabase
      .from("baustelle_info")
      .delete()
      .eq(
        "baustelle_id",
        Number(baustelleId)
      )
      .eq("type", infoField);

    const payload =
      buildInfoPayload(
        infoField,
        infoValue.trim()
      );

    const { error } =
      await supabase
        .from("baustelle_info")
        .insert([payload]);

    if (error) {
      alert(
        t.errorSave +
          ": " +
          error.message
      );

      return;
    }

    playNotificationSound();

    setShowInfoForm(false);
    setEditingField("");
    setInfoValue("");

    await loadInfo();
  }

  async function deleteInfoField(
    field: string
  ) {
    const ok = confirm(
      t.deleteInfoConfirm
    );

    if (!ok) return;

    const { error } =
      await supabase
        .from("baustelle_info")
        .delete()
        .eq(
          "baustelle_id",
          Number(baustelleId)
        )
        .eq("type", field);

    if (error) {
      alert(
        t.errorDelete +
          ": " +
          error.message
      );

      return;
    }

    await loadInfo();
  }

  async function countRows(
    tableName: string
  ) {
    const { count } =
      await supabase
        .from(tableName)
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq(
          "baustelle_id",
          baustelleId
        );

    return count || 0;
  }

  async function checkIfBaustelleHasEntries() {
    const prostorijeCount =
      await countRows(
        "prostorije"
      );

    const satiCount =
      await countRows(
        "baustelle_hours"
      );

    const materijalCount =
      await countRows(
        "material_entries"
      );

    const roomMaterialCount =
      await countRows(
        "room_material"
      );

    const photosCount =
      await countRows(
        "room_photos"
      );

    const produktivnostCount =
      await countRows(
        "produktivnost"
      );

    return (
      prostorijeCount +
        satiCount +
        materijalCount +
        roomMaterialCount +
        photosCount +
        produktivnostCount >
      0
    );
  }

  async function archiveBaustelle() {
    const ok = confirm(
      t.archiveConfirm
    );

    if (!ok) return;

    const { error } =
      await supabase
        .from("baustellen")
        .update({
          status: "Archiv",
        })
        .eq(
          "id",
          baustelleId
        );

    if (error) {
      alert(
        t.errorArchive +
          ": " +
          error.message
      );

      return;
    }

    router.push("/baustellen");
  }

  async function deleteBaustelle() {
    const hasEntries =
      await checkIfBaustelleHasEntries();

    if (
      hasEntries &&
      workerRole !== "admin"
    ) {
      alert(
        t.hasEntriesNoAdmin
      );

      return;
    }

    const ok = confirm(
      hasEntries
        ? t.deleteWithEntries
        : t.deleteEmpty
    );

    if (!ok) return;

    const { error } =
      await supabase
        .from("baustellen")
        .delete()
        .eq(
          "id",
          baustelleId
        );

    if (error) {
      alert(
        t.errorDelete +
          ": " +
          error.message
      );

      return;
    }

    router.push("/baustellen");
  }

  const visibleInfoFields =
    infoFields.filter(
      (field) =>
        info[field.key]
    );

  if (
    loading ||
    !baustelle
  ) {
    return (
      <main style={mainStyle}>
        <p>{t.loading}</p>
      </main>
    );
  }

  return (
    <main style={mainStyle}>
      <Link
        href="/baustellen"
        style={backLinkStyle}
      >
        ← {t.back}
      </Link>

      <h1 style={titleStyle}>
        {baustelle.naziv ||
          "Baustelle"}
      </h1>

      {/* ======================
          GORNJI BLOK
      ====================== */}

      <div
        style={
          topInfoBoxStyle
        }
      >
        <a
          href={
            googleMapsLink(info.google_maps || "") ||
            "#"
          }
          target={
            info.google_maps
              ? "_blank"
              : "_self"
          }
          onClick={(e) => {
            if (
              !info.google_maps
            ) {
              e.preventDefault();

              alert(t.noGoogle);
            }
          }}
          style={
            googleButtonStyle
          }
        >
          <div
            style={
              googleIconStyle
            }
          >
            📍
          </div>

          <div
            style={
              googleTitleStyle
            }
          >
            {t.googleLocation}
          </div>

          <div
            style={
              googleSmallTextStyle
            }
          >
            {t.openGoogle}
          </div>
        </a>

        <a
          href={
            info.visualization_3d ||
            "#"
          }
          target={
            info.visualization_3d
              ? "_blank"
              : "_self"
          }
          onClick={(e) => {
            if (
              !info.visualization_3d
            ) {
              e.preventDefault();

              alert(t.no3d);
            }
          }}
          style={
            visualizationButtonStyle
          }
        >
          <div
            style={
              googleIconStyle
            }
          >
            🏗️
          </div>

          <div
            style={
              googleTitleStyle
            }
          >
            {t.visualization3d}
          </div>

          <div
            style={
              googleSmallTextStyle
            }
          >
            {
              t.openVisualization3d
            }
          </div>
        </a>

        {isAdmin && <section style={{ border: "1px solid #d97706", borderRadius: 12, padding: 14, margin: "16px 0", color: "inherit" }}>
          <strong>{lang === "de" ? "Abrechnungsart für Digitalen Polier" : "Način obračuna za Digitalnog poslovođu"}</strong>
          <p>{lang === "de" ? "Nur Administratoren können die Abrechnungsart festlegen." : "Samo administrator može odrediti način obračuna."}</p>
          <select aria-label="Način obračuna" value={billingMode} disabled={!billingReady || billingSaving} onChange={e => { const mode = e.target.value; if (mode === "m2" || mode === "position") void saveBillingMode(mode); }} style={{ padding: 10, maxWidth: "100%" }}>
            <option value="unknown">{lang === "de" ? "Nicht festgelegt" : "Nije određeno"}</option>
            <option value="m2">m² — {lang === "de" ? "Flächenabrechnung" : "Obračun površine"}</option>
            <option value="position">{lang === "de" ? "Nach Angebotspositionen" : "Prema pozicijama iz ponude"}</option>
          </select>
          {!billingReady && <p role="status">{lang === "de" ? "Einstellung erst nach Datenbankmigration verfügbar." : "Postavka će biti dostupna nakon migracije baze."}</p>}
          {billingMessage && <p role="status">{billingMessage}</p>}
        </section>}
        {/* BAU DOKUMENTATION SAMO ADMIN */}

        {isAdmin && (
          <Link
            href={`/baustellen/${baustelleId}/bau-dokumentation`}
            style={
              bauDocumentationButtonStyle
            }
          >
            <div
              style={
                googleIconStyle
              }
            >
              📋
            </div>

            <div
              style={
                googleTitleStyle
              }
            >
              {
                t.bauDocumentation
              }
            </div>

            <div
              style={
                googleSmallTextStyle
              }
            >
              {
                t.openBauDocumentation
              }
            </div>
          </Link>
        )}

        {/* AI ponuda – samo administrator, bez promjena ostalih modula */}
        {isAdmin && (
          <Link
            href={"/admin/ai-unosi?siteId=" + encodeURIComponent(baustelleId) + "&kind=angebot"}
            style={aiOfferButtonStyle}
          >
            <div style={googleIconStyle}>🤖</div>
            <div style={googleTitleStyle}>{t.aiOffer}</div>
            <div style={googleSmallTextStyle}>{t.aiOfferDescription}</div>
          </Link>
        )}

        <div
          style={
            topDividerStyle
          }
        />

        <div
          style={
            basicInfoStyle
          }
        >
          {baustelle.lokacija && (
            <p>
              <strong>
                {t.location}:
              </strong>{" "}
              {
                baustelle.lokacija
              }
            </p>
          )}

          <p>
            <strong>
              {t.status}:
            </strong>{" "}

            {baustelle.status ===
            "Aktiv"
              ? t.active
              : baustelle.status}
          </p>
        </div>
      </div>

      {/* ======================
          INFORMACIJE
      ====================== */}

      <div
        style={
          infoSectionStyle
        }
      >
        <div
          style={
            infoHeaderStyle
          }
        >
          <h2
            style={
              sectionTitleStyle
            }
          >
            ℹ️ {t.siteInfo}
          </h2>

          {isAdmin && (
            <button
              onClick={
                startAddInfo
              }
              style={
                buttonStyle
              }
            >
              + {t.addInfo}
            </button>
          )}
        </div>

        {showInfoForm &&
          isAdmin && (
            <div
              style={
                infoFormStyle
              }
            >
              <select
                value={
                  infoField
                }
                onChange={(e) => {
                  setInfoField(
                    e.target
                      .value
                  );

                  setInfoValue(
                    info[
                      e.target
                        .value
                    ] || ""
                  );
                }}
                disabled={
                  !!editingField
                }
                style={
                  inputStyle
                }
              >
                <option value="google_maps">
                  📍{" "}
                  {
                    t.googleLocation
                  }
                </option>

                <option value="visualization_3d">
                  🏗️{" "}
                  {
                    t.visualization3d
                  }
                </option>

                {infoFields.map(
                  (field) => (
                    <option
                      key={
                        field.key
                      }
                      value={
                        field.key
                      }
                    >
                      {
                        field.icon
                      }{" "}
                      {getInfoLabel(
                        field.key
                      )}
                    </option>
                  )
                )}
              </select>

              <textarea
                value={
                  infoValue
                }
                onChange={(e) =>
                  setInfoValue(
                    e.target
                      .value
                  )
                }
                placeholder={
                  t.value
                }
                style={
                  textareaStyle
                }
              />

              <div
                style={
                  formButtonsStyle
                }
              >
                <button
                  onClick={
                    saveInfoField
                  }
                  style={
                    saveButtonStyle
                  }
                >
                  {t.save}
                </button>

                <button
                  onClick={() => {
                    setShowInfoForm(
                      false
                    );

                    setEditingField(
                      ""
                    );

                    setInfoValue(
                      ""
                    );
                  }}
                  style={
                    smallDarkButtonStyle
                  }
                >
                  {t.close}
                </button>
              </div>
            </div>
          )}

        {visibleInfoFields.length ===
        0 ? (
          <p
            style={
              emptyInfoStyle
            }
          >
            {t.emptyInfo}
          </p>
        ) : (
          <div
            style={
              infoGridStyle
            }
          >
            {visibleInfoFields.map(
              (field) => (
                <div
                  key={
                    field.key
                  }
                  style={
                    infoItemStyle
                  }
                >
                  <div
                    style={
                      infoIconStyle
                    }
                  >
                    {
                      field.icon
                    }
                  </div>

                  <div
                    style={
                      infoTextWrapStyle
                    }
                  >
                    <strong>
                      {getInfoLabel(
                        field.key
                      )}
                    </strong>

                    <p
                      style={
                        infoTextStyle
                      }
                    >
                      {
                        info[
                          field.key
                        ]
                      }
                    </p>

                    {isAdmin && (
                      <div
                        style={
                          smallActionRowStyle
                        }
                      >
                        <button
                          onClick={() =>
                            startEditInfo(
                              field.key
                            )
                          }
                          style={
                            smallEditButtonStyle
                          }
                        >
                          {t.edit}
                        </button>

                        <button
                          onClick={() =>
                            deleteInfoField(
                              field.key
                            )
                          }
                          style={
                            smallDeleteButtonStyle
                          }
                        >
                          {t.delete}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* ======================
          DODANE PROSTORIJE
      ====================== */}

      <div
        style={
          roomsBoxStyle
        }
      >
        <h2
          style={
            sectionTitleStyle
          }
        >
          {t.addedRooms}
        </h2>

        {rooms.length === 0 ? (
          <p
            style={
              emptyInfoStyle
            }
          >
            {t.noRooms}
          </p>
        ) : (
          <div
            style={
              roomListStyle
            }
          >
            {rooms.map(
              (room) => (
                <Link
                  key={
                    room.id
                  }
                  href={`/baustellen/${baustelleId}/prostorije/${room.id}`}
                  style={
                    roomBadgeStyle
                  }
                >
                  {room.naziv ||
                    room.name ||
                    t.room}
                </Link>
              )
            )}
          </div>
        )}
      </div>

      {/* =========================================
          GRUPNA PRODUKTIVNOST - SAMO ADMIN
      ========================================= */}

      {isAdmin && (
        <Link
          href={`/baustellen/${baustelleId}/produktivnost-grupno`}
          style={
            groupProductivityButtonStyle
          }
        >
          📊{" "}
          {
            t.groupProductivity
          }
        </Link>
      )}

      {/* ======================
          GLAVNA DUGMAD
      ====================== */}

      <div
        style={
          gridStyle
        }
      >
        <Link
          href={`/baustellen/${baustelleId}/prostorije`}
          style={
            buttonStyle
          }
        >
          {t.addRooms}
        </Link>

        <Link
          href={`/baustellen/${baustelleId}/pregled`}
          style={
            buttonStyle
          }
        >
          {t.overview}
        </Link>

        <Link
          href={`/baustellen/${baustelleId}/arbeitsinfo`}
          style={
            buttonStyle
          }
        >
          {t.arbeitsinfo}
        </Link>

        <Link
          href={`/baustellen/${baustelleId}/regiebericht`}
          style={
            buttonStyle
          }
        >
          {t.regiebericht}
        </Link>
      </div>

      {/* ======================
          ARHIVA / BRISANJE
      ====================== */}

      <div
        style={
          actionBoxStyle
        }
      >
        <button
          onClick={
            archiveBaustelle
          }
          style={
            archiveButtonStyle
          }
        >
          {t.closeSite}
        </button>

        <button
          onClick={
            deleteBaustelle
          }
          style={
            deleteButtonStyle
          }
        >
          {t.deleteSite}
        </button>
      </div>
    </main>
  );
}

/* =====================================================
   STILOVI
===================================================== */

const mainStyle: any = {
  background: "#000",
  minHeight: "100vh",
  color: "white",
  padding: "40px",
};

const backLinkStyle: any = {
  color: "#3b82f6",
  textDecoration: "none",
  fontWeight: "bold",
  fontSize: "18px",
};

const titleStyle: any = {
  fontSize: "56px",
  fontWeight: "bold",
  marginTop: "25px",
  marginBottom: "30px",
};

const topInfoBoxStyle: any = {
  background: "#111",
  padding: "25px",
  borderRadius: "20px",
  marginBottom: "25px",

  display: "flex",
  alignItems: "center",

  gap: "30px",

  flexWrap: "wrap",
};

const googleButtonStyle: any = {
  background: "#2563eb",
  color: "white",

  borderRadius: "16px",

  padding: "25px 35px",

  minWidth: "260px",

  textDecoration: "none",

  textAlign: "center",

  fontWeight: "bold",

  display: "block",
};

const visualizationButtonStyle: any = {
  background: "#7c3aed",
  color: "white",

  borderRadius: "16px",

  padding: "25px 35px",

  minWidth: "260px",

  textDecoration: "none",

  textAlign: "center",

  fontWeight: "bold",

  display: "block",
};

const bauDocumentationButtonStyle: any = {
  background: "#059669",
  color: "white",

  borderRadius: "16px",

  padding: "25px 35px",

  minWidth: "260px",

  textDecoration: "none",

  textAlign: "center",

  fontWeight: "bold",

  display: "block",
};

const aiOfferButtonStyle: any = {
  ...bauDocumentationButtonStyle,
  background: "#b45309",
};

const googleIconStyle: any = {
  fontSize: "40px",
  marginBottom: "10px",
};

const googleTitleStyle: any = {
  fontSize: "22px",
  marginBottom: "8px",
};

const googleSmallTextStyle: any = {
  fontSize: "15px",
  opacity: 0.9,
};

const topDividerStyle: any = {
  width: "1px",
  minHeight: "120px",
  background: "#333",
};

const basicInfoStyle: any = {
  lineHeight: "1.7",
  fontSize: "17px",
};

const infoSectionStyle: any = {
  background: "#111",
  padding: "25px",
  borderRadius: "20px",
  marginBottom: "25px",
};

const infoHeaderStyle: any = {
  display: "flex",

  justifyContent:
    "space-between",

  alignItems: "center",

  gap: "15px",

  flexWrap: "wrap",

  marginBottom: "20px",
};

const sectionTitleStyle: any = {
  fontSize: "26px",
  fontWeight: "bold",
  marginBottom: "15px",
};

const infoFormStyle: any = {
  background: "#000",

  border: "1px solid #333",

  borderRadius: "16px",

  padding: "20px",

  marginBottom: "20px",
};

const inputStyle: any = {
  width: "100%",

  padding: "14px",

  borderRadius: "12px",

  border: "1px solid #333",

  background: "#1f2937",

  color: "white",

  fontSize: "16px",

  marginBottom: "14px",
};

const textareaStyle: any = {
  width: "100%",

  minHeight: "120px",

  padding: "14px",

  borderRadius: "12px",

  border: "1px solid #333",

  background: "#1f2937",

  color: "white",

  fontSize: "16px",

  marginBottom: "14px",

  resize: "vertical",
};

const formButtonsStyle: any = {
  display: "flex",
  gap: "12px",
  flexWrap: "wrap",
};

const infoGridStyle: any = {
  display: "grid",

  gridTemplateColumns:
    "repeat(auto-fit, minmax(260px, 1fr))",

  gap: "18px",
};

const infoItemStyle: any = {
  display: "flex",

  gap: "14px",

  borderBottom:
    "1px solid #2a2a2a",

  paddingBottom: "14px",
};

const infoIconStyle: any = {
  fontSize: "28px",
};

const infoTextWrapStyle: any = {
  flex: 1,
};

const infoTextStyle: any = {
  whiteSpace: "pre-wrap",

  lineHeight: "1.5",

  marginTop: "6px",
};

const smallActionRowStyle: any = {
  display: "flex",
  gap: "8px",
  marginTop: "10px",
};

const smallEditButtonStyle: any = {
  background: "#2563eb",

  color: "white",

  border: "none",

  borderRadius: "8px",

  padding: "7px 10px",

  cursor: "pointer",

  fontWeight: "bold",
};

const smallDeleteButtonStyle: any = {
  background: "#dc2626",

  color: "white",

  border: "none",

  borderRadius: "8px",

  padding: "7px 10px",

  cursor: "pointer",

  fontWeight: "bold",
};

const emptyInfoStyle: any = {
  color: "#9ca3af",
};

const roomsBoxStyle: any = {
  background: "#111",

  padding: "25px",

  borderRadius: "20px",

  marginBottom: "25px",
};

const roomListStyle: any = {
  display: "flex",

  flexWrap: "wrap",

  gap: "12px",
};

const roomBadgeStyle: any = {
  background: "#1f2937",

  color: "white",

  padding: "14px 18px",

  borderRadius: "12px",

  textDecoration: "none",

  fontWeight: "bold",
};

/* GRUPNA PRODUKTIVNOST */

const groupProductivityButtonStyle: any = {
  display: "flex",

  justifyContent: "center",

  alignItems: "center",

  width: "100%",

  boxSizing: "border-box",

  padding: "24px",

  marginBottom: "25px",

  background: "#059669",

  color: "white",

  borderRadius: "16px",

  fontSize: "22px",

  fontWeight: "bold",

  textDecoration: "none",

  cursor: "pointer",
};

const gridStyle: any = {
  display: "grid",

  gridTemplateColumns:
    "repeat(auto-fit, minmax(260px, 1fr))",

  gap: "20px",

  marginBottom: "25px",
};

const buttonStyle: any = {
  display: "flex",

  justifyContent: "center",

  alignItems: "center",

  padding: "25px",

  background: "#2563eb",

  color: "white",

  borderRadius: "16px",

  fontSize: "20px",

  fontWeight: "bold",

  textDecoration: "none",

  border: "none",

  cursor: "pointer",
};

const actionBoxStyle: any = {
  background: "#111",

  padding: "25px",

  borderRadius: "20px",

  display: "flex",

  gap: "20px",

  flexWrap: "wrap",
};

const archiveButtonStyle: any = {
  background: "#f97316",

  color: "white",

  padding: "16px 24px",

  border: "none",

  borderRadius: "12px",

  fontSize: "18px",

  fontWeight: "bold",

  cursor: "pointer",
};

const deleteButtonStyle: any = {
  background: "#dc2626",

  color: "white",

  padding: "16px 24px",

  border: "none",

  borderRadius: "12px",

  fontSize: "18px",

  fontWeight: "bold",

  cursor: "pointer",
};

const saveButtonStyle: any = {
  background: "#16a34a",

  color: "white",

  padding: "14px 20px",

  border: "none",

  borderRadius: "12px",

  fontSize: "16px",

  fontWeight: "bold",

  cursor: "pointer",
};

const smallDarkButtonStyle: any = {
  background: "#374151",

  color: "white",

  padding: "14px 20px",

  border: "none",

  borderRadius: "12px",

  fontSize: "16px",

  fontWeight: "bold",

  cursor: "pointer",
};