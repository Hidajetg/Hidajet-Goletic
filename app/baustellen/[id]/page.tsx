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
    aiOffer: "KI – Angebot & Kontrolle",
    aiOfferDescription: "Angebot laden · Material und Arbeit prüfen",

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
    aiOffer: "AI – Ponuda i kontrola",
    aiOfferDescription: "Učitaj ponudu · plan i potrošnja",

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
    aiOffer: "AI – Offer control",
    aiOfferDescription: "Upload offer · plan and consumption",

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
    aiOffer: "AI – Taklif nazorati",
    aiOfferDescription: "Taklifni yuklash · material nazorati",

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
    aiOffer: "AI – Nabídka a kontrola",
    aiOfferDescription: "Nahrát nabídku · plán a spotřeba",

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
  const [lang, setLang] = useState("de");
  const [loading, setLoading] = useState(true);
  const [deletingSite, setDeletingSite] = useState(false);

  const [showInfoForm, setShowInfoForm] = useState(false);
  const [infoField, setInfoField] = useState("google_maps");
  const [infoValue, setInfoValue] = useState("");
  const [editingField, setEditingField] = useState("");

  const t = translations[lang] || translations.de;

  // ADMIN PROVJERA
  const isAdmin = workerRole === "admin";

  useEffect(() => {
    const role =
      localStorage.getItem("worker_role") || "worker";

    const savedLang =
      localStorage.getItem("lang") || "de";

    setWorkerRole(role);
    setLang(savedLang);

    loadAll();
  }, []);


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

  async function archiveBaustelle() {
    if (!isAdmin) return;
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
    if (!isAdmin || deletingSite) return;
    const siteName = String(baustelle?.naziv || baustelle?.name || baustelleId);
    const warning = ({
      de: "Diese Baustelle endgültig löschen? Der zugehörige Baustellenchat, Regieberichte, Kalendereinträge und weitere direkt verknüpfte Daten können dabei dauerhaft gelöscht werden. Wenn du die Dokumentation behalten willst, verwende stattdessen Archivieren.",
      ba: "Trajno obrisati ovo gradilište? Pripadajući grupni chat, režijski izvještaji, kalendarski unosi i drugi direktno povezani podaci mogu biti trajno obrisani. Za čuvanje dokumentacije koristi Zatvori Baustelle (arhiva).",
      en: "Permanently delete this site? Its site chat, daywork reports, calendar entries and other directly linked records may be permanently deleted. To keep the documentation, archive the site instead.",
      uz: "Bu obyekt butunlay o‘chirilsinmi? Obyekt chati, hisobotlar, taqvim yozuvlari va boshqa bog‘langan ma’lumotlar butunlay o‘chirilishi mumkin. Hujjatlarni saqlash uchun arxivlashdan foydalaning.",
      cz: "Trvale smazat tuto stavbu? Chat stavby, výkazy, kalendář a další přímo propojené záznamy mohou být trvale smazány. Chcete-li dokumentaci zachovat, stavbu archivujte."
    } as Record<string,string>)[lang] || "Baustelle endgültig löschen?";
    if (!confirm(siteName + "\n\n" + warning)) return;
    setDeletingSite(true);
    try {
      const response = await fetch("/api/admin/delete-baustelle", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId: baustelleId, confirm: true }),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        const messages = ({
          de: response.status === 403 ? "Bitte erneut als Administrator anmelden." : "Die Baustelle konnte nicht gelöscht werden. Bitte aktualisieren und erneut versuchen.",
          ba: response.status === 403 ? "Prijavi se ponovo kao administrator." : "Gradilište nije obrisano. Osvježi aplikaciju i pokušaj ponovo.",
          en: response.status === 403 ? "Please sign in again as an administrator." : "The site could not be deleted. Refresh and retry.",
          uz: response.status === 403 ? "Administrator sifatida qayta kiring." : "Obyekt o‘chirilmadi. Yangilang va qayta urinib ko‘ring.",
          cz: response.status === 403 ? "Přihlaste se znovu jako správce." : "Stavbu se nepodařilo smazat. Obnovte stránku a zkuste znovu."
        } as Record<string,string>);
        alert(messages[lang] || messages.de);
        return;
      }
      router.push("/baustellen");
      router.refresh();
    } catch (error) {
      console.error("Site deletion failed", error);
      alert(t.errorDelete);
    } finally { setDeletingSite(false); }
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
      <main style={isAdmin ? mainStyle : {...mainStyle,padding:12}}>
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

      <h1 style={isAdmin ? titleStyle : {...titleStyle,fontSize:26,marginTop:12,marginBottom:12,overflowWrap:"anywhere"}}>
        {baustelle.naziv ||
          "Baustelle"}
      </h1>

      <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:12,marginBottom:18,color:"#cbd5e1",fontSize:14}}>
        {baustelle.lokacija && <span>📍 {baustelle.lokacija}</span>}
        <span style={{background:baustelle.status === "Aktiv" ? "#123e32" : "#334155",color:baustelle.status === "Aktiv" ? "#86efac" : "#e2e8f0",borderRadius:999,padding:"4px 11px",fontWeight:650}}>
          {baustelle.status === "Aktiv" ? t.active : baustelle.status}
        </span>
      </div>

      <div
        style={isAdmin ? topInfoBoxStyle : {...topInfoBoxStyle,display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",padding:8,gap:8,marginBottom:10}}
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
          style={isAdmin ? googleButtonStyle : {...googleButtonStyle,minWidth:0,padding:"10px 6px",borderRadius:10,overflowWrap:"anywhere"}}
        >
          <div
            style={isAdmin ? googleIconStyle : {...googleIconStyle,fontSize:22,marginBottom:3}}
          >
            📍
          </div>

          <div
            style={isAdmin ? googleTitleStyle : {...googleTitleStyle,fontSize:14,marginBottom:3}}
          >
            {t.googleLocation}
          </div>

          <div
            style={isAdmin ? googleSmallTextStyle : {...googleSmallTextStyle,fontSize:11}}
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
          style={isAdmin ? visualizationButtonStyle : {...visualizationButtonStyle,minWidth:0,padding:"10px 6px",borderRadius:10,overflowWrap:"anywhere"}}
        >
          <div
            style={isAdmin ? googleIconStyle : {...googleIconStyle,fontSize:22,marginBottom:3}}
          >
            🏗️
          </div>

          <div
            style={isAdmin ? googleTitleStyle : {...googleTitleStyle,fontSize:14,marginBottom:3}}
          >
            {t.visualization3d}
          </div>

          <div
            style={isAdmin ? googleSmallTextStyle : {...googleSmallTextStyle,fontSize:11}}
          >
            {
              t.openVisualization3d
            }
          </div>
        </a>

        {/* BAU DOKUMENTATION SAMO ADMIN */}

        {isAdmin && (
          <Link
            href={`/baustellen/${baustelleId}/bau-dokumentation`}
            style={
              bauDocumentationButtonStyle
            }
          >
            <div
              style={isAdmin ? googleIconStyle : {...googleIconStyle,fontSize:22,marginBottom:3}}
            >
              📋
            </div>

            <div
              style={isAdmin ? googleTitleStyle : {...googleTitleStyle,fontSize:14,marginBottom:3}}
            >
              {
                t.bauDocumentation
              }
            </div>

            <div
              style={isAdmin ? googleSmallTextStyle : {...googleSmallTextStyle,fontSize:11}}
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
            <div style={isAdmin ? googleIconStyle : {...googleIconStyle,fontSize:22,marginBottom:3}}>🤖</div>
            <div style={isAdmin ? googleTitleStyle : {...googleTitleStyle,fontSize:14,marginBottom:3}}>{t.aiOffer}</div>
            <div style={isAdmin ? googleSmallTextStyle : {...googleSmallTextStyle,fontSize:11}}>{t.aiOfferDescription}</div>
          </Link>
        )}


      </div>

      {/* ======================
          INFORMACIJE
      ====================== */}

      {(isAdmin || visibleInfoFields.length > 0) && <div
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
              style={isAdmin ? buttonStyle : {...buttonStyle,padding:12,fontSize:16}}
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
      </div>}

      {/* ======================
          DODANE PROSTORIJE
      ====================== */}

      <div
        style={isAdmin ? roomsBoxStyle : {...roomsBoxStyle,padding:12,marginBottom:10}}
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
        style={isAdmin ? gridStyle : {...gridStyle,gridTemplateColumns:"1fr",gap:8,marginBottom:10}}
      >
        <Link
          href={`/baustellen/${baustelleId}/prostorije`}
          style={isAdmin ? buttonStyle : {...buttonStyle,padding:12,fontSize:16}}
        >
          {t.addRooms}
        </Link>

        {isAdmin && <Link
          href={`/baustellen/${baustelleId}/pregled`}
          style={isAdmin ? buttonStyle : {...buttonStyle,padding:12,fontSize:16}}
        >
          {t.overview}
        </Link>}

        <Link
          href={`/baustellen/${baustelleId}/arbeitsinfo`}
          style={isAdmin ? buttonStyle : {...buttonStyle,padding:12,fontSize:16}}
        >
          {t.arbeitsinfo}
        </Link>

        <Link
          href={`/baustellen/${baustelleId}/regiebericht`}
          style={isAdmin ? buttonStyle : {...buttonStyle,padding:12,fontSize:16}}
        >
          {t.regiebericht}
        </Link>
      </div>

      {/* ======================
          ARHIVA / BRISANJE
      ====================== */}

      {isAdmin && <div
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
          onClick={deleteBaustelle}
          disabled={deletingSite}
          style={
            deleteButtonStyle
          }
        >
          {t.deleteSite}
        </button>
      </div>}
    </main>
  );
}

/* =====================================================
   STILOVI
===================================================== */

const mainStyle: any = {
  "background": "#080d16",
  "minHeight": "100vh",
  "color": "#f8fafc",
  "padding": "clamp(14px, 2.4vw, 32px)",
  "boxSizing": "border-box",
  "width": "100%",
  "overflowX": "hidden"
};

const backLinkStyle: any = {
  "color": "#93c5fd",
  "textDecoration": "none",
  "fontWeight": 600,
  "fontSize": "14px"
};

const titleStyle: any = {
  "fontSize": "clamp(28px, 3vw, 38px)",
  "fontWeight": 750,
  "marginTop": "14px",
  "marginBottom": "7px",
  "letterSpacing": "-0.03em",
  "overflowWrap": "anywhere"
};

const topInfoBoxStyle: any = {
  "background": "#111827",
  "padding": "14px",
  "borderRadius": "16px",
  "marginBottom": "16px",
  "display": "grid",
  "gridTemplateColumns": "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
  "gap": "12px",
  "border": "1px solid #253044"
};

const googleButtonStyle: any = {
  "background": "#1d4ed8",
  "color": "white",
  "borderRadius": "12px",
  "padding": "16px 12px",
  "minWidth": 0,
  "textDecoration": "none",
  "textAlign": "center",
  "fontWeight": 650,
  "display": "block",
  "overflowWrap": "anywhere"
};

const visualizationButtonStyle: any = {
  "background": "#6d28d9",
  "color": "white",
  "borderRadius": "12px",
  "padding": "16px 12px",
  "minWidth": 0,
  "textDecoration": "none",
  "textAlign": "center",
  "fontWeight": 650,
  "display": "block",
  "overflowWrap": "anywhere"
};

const bauDocumentationButtonStyle: any = {
  "background": "#047857",
  "color": "white",
  "borderRadius": "12px",
  "padding": "16px 12px",
  "minWidth": 0,
  "textDecoration": "none",
  "textAlign": "center",
  "fontWeight": 650,
  "display": "block",
  "overflowWrap": "anywhere"
};

const aiOfferButtonStyle: any = {
  "background": "#1e3a8a",
  "color": "white",
  "borderRadius": "12px",
  "padding": "16px 12px",
  "minWidth": 0,
  "textDecoration": "none",
  "textAlign": "center",
  "fontWeight": 650,
  "display": "block",
  "overflowWrap": "anywhere"
};

const googleIconStyle: any = {
  "fontSize": "25px",
  "marginBottom": "7px"
};

const googleTitleStyle: any = {
  "fontSize": "16px",
  "marginBottom": "4px"
};

const googleSmallTextStyle: any = {
  "fontSize": "12px",
  "opacity": 0.88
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
  "background": "#111827",
  "padding": "clamp(14px, 2vw, 22px)",
  "borderRadius": "16px",
  "marginBottom": "16px",
  "border": "1px solid #253044"
};

const infoHeaderStyle: any = {
  "display": "flex",
  "justifyContent": "space-between",
  "alignItems": "center",
  "gap": "12px",
  "flexWrap": "wrap",
  "marginBottom": "12px"
};

const sectionTitleStyle: any = {
  "fontSize": "19px",
  "fontWeight": 700,
  "margin": 0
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
  "background": "#111827",
  "padding": "clamp(14px, 2vw, 22px)",
  "borderRadius": "16px",
  "marginBottom": "16px",
  "border": "1px solid #253044"
};

const roomListStyle: any = {
  display: "flex",

  flexWrap: "wrap",

  gap: "12px",
};

const roomBadgeStyle: any = {
  "background": "#1e293b",
  "color": "#f8fafc",
  "padding": "11px 16px",
  "borderRadius": "10px",
  "textDecoration": "none",
  "fontWeight": 650,
  "border": "1px solid #334155"
};

/* GRUPNA PRODUKTIVNOST */

const groupProductivityButtonStyle: any = {
  "display": "flex",
  "justifyContent": "center",
  "alignItems": "center",
  "width": "100%",
  "boxSizing": "border-box",
  "padding": "15px",
  "marginBottom": "16px",
  "background": "#047857",
  "color": "white",
  "borderRadius": "12px",
  "fontSize": "16px",
  "fontWeight": 650,
  "textDecoration": "none",
  "cursor": "pointer"
};

const gridStyle: any = {
  "display": "grid",
  "gridTemplateColumns": "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
  "gap": "12px",
  "marginBottom": "16px"
};

const buttonStyle: any = {
  "display": "flex",
  "justifyContent": "center",
  "alignItems": "center",
  "padding": "13px 18px",
  "background": "#2563eb",
  "color": "white",
  "borderRadius": "10px",
  "fontSize": "15px",
  "fontWeight": 650,
  "textDecoration": "none",
  "border": "none",
  "cursor": "pointer"
};

const actionBoxStyle: any = {
  "background": "#111827",
  "padding": "16px",
  "borderRadius": "14px",
  "display": "flex",
  "gap": "12px",
  "flexWrap": "wrap",
  "border": "1px solid #253044"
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