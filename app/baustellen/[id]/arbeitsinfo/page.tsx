"use client";
import { capturePickedFiles } from "../../../lib/capture-picked-files";


import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { useNativeBack } from "../../../lib/use-native-back";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";

const attachmentUi = {
  de: { choose: "Dateien auswählen", selected: "Ausgewählt", save: "Dateien speichern", saving: "Dateien werden hochgeladen", clear: "Auswahl leeren", saved: "Dateien gespeichert", unsupported: "Nicht unterstütztes Dateiformat", empty: "Leere Datei" },
  ba: { choose: "Odaberi datoteke", selected: "Odabrano", save: "Spremi datoteke", saving: "Datoteke se učitavaju", clear: "Poništi odabir", saved: "Datoteke spremljene", unsupported: "Nepodržan format datoteke", empty: "Prazna datoteka" },
  en: { choose: "Choose files", selected: "Selected", save: "Save files", saving: "Uploading files", clear: "Clear selection", saved: "Files saved", unsupported: "Unsupported file format", empty: "Empty file" },
  uz: { choose: "Fayllarni tanlash", selected: "Tanlangan", save: "Fayllarni saqlash", saving: "Fayllar yuklanmoqda", clear: "Tanlovni tozalash", saved: "Fayllar saqlandi", unsupported: "Fayl formati qo‘llab-quvvatlanmaydi", empty: "Bo‘sh fayl" },
  cz: { choose: "Vybrat soubory", selected: "Vybráno", save: "Uložit soubory", saving: "Nahrávání souborů", clear: "Zrušit výběr", saved: "Soubory uloženy", unsupported: "Nepodporovaný formát souboru", empty: "Prázdný soubor" },
};

const workCategories = [
  {
    title: "Vorbereitung",
    items: [
      "Abdecken",
      "Reinigung",
      "Vorbereitung Beton",
      "Untergrund vorbereiten",
      "Grundierung",
      "Spachteln",
      "Netz + Kleber",
      "Ausgleichsmasse",
      "Estrich",
      "Estrich nur Dusche",
      "Schleifen Boden",
    ],
  },
  {
    title: "Trockenbau",
    items: [
      "Trockenbau Decke abhängen",
      "Trockenbau Wand",
      "Vorwandinstallation",
      "Revisionsklappe",
      "Badewanne einmauern",
      "Träger montieren",
      "Vorbereitungsbeton",
    ],
  },
  {
    title: "Abdichtung",
    items: [
      "Abdichtung Boden",
      "Abdichtung Wand",
      "Abdichtung Dusche",
      "Dichtband",
      "Manschetten",
    ],
  },
  {
    title: "Fliesenarbeiten",
    items: [
      "Wandfliesen verlegen",
      "Bodenfliesen verlegen",
      "Sockelleisten",
      "Gehrung schneiden",
      "Schienen montieren",
      "Stufen verlegen",
      "Treppen sanieren",
    ],
  },
  {
    title: "Terrasse",
    items: [
      "Terrasse verlegen",
      "Stelzlager Terrasse",
      "Kies Terrasse",
      "Drainagematte",
    ],
  },
  {
    title: "Verfugung",
    items: ["Verfugen", "Silikon", "Fuge reparieren", "Silikon reparieren"],
  },
  {
    title: "Putz / Maler",
    items: [
      "Edelputz",
      "Verputzen",
      "Glätten",
      "Malerarbeiten",
      "Ausbesserung Maler",
    ],
  },
  {
    title: "Abschluss",
    items: ["Feinreinigung", "Mängel beseitigen", "Übergabe vorbereiten"],
  },
];

const toolList = [
  "Schleifmaschine",
  "Staubsauger",
  "Multitool",
  "Bohrmaschine",
  "Fliesenschneidmaschine 120 cm",
  "Wasserschneidmaschine",
  "Gehrungsschneider",
  "Akkuschrauber",
  "Hobelmaschine",
];

const materialModules = [
  {
    key: "untergrund",
    titleKey: "undergrund",
    groupName: "Priprema podloge",
    icon: "📦",
  },
  {
    key: "estrich",
    titleKey: "estrich",
    groupName: "Estrich",
    icon: "📦",
  },
  {
    key: "abdichtung",
    titleKey: "abdichtung",
    groupName: "Hidroizolacija",
    icon: "📦",
  },
  {
    key: "kleber",
    titleKey: "glue",
    groupName: "Ljepilo",
    icon: "📦",
  },
  {
    key: "schienen",
    titleKey: "rails",
    groupName: "Schienen",
    icon: "📦",
  },
  {
    key: "fugen",
    titleKey: "fugen",
    groupName: "Fuge",
    icon: "📦",
  },
  {
    key: "silikon",
    titleKey: "silikon",
    groupName: "Silikoni",
    icon: "📦",
  },
];

const taskTranslations: any = {
  ba: {
    Vorbereitung: "Priprema",
    Trockenbau: "Suha gradnja",
    Abdichtung: "Hidroizolacija",
    Fliesenarbeiten: "Keramičarski radovi",
    Terrasse: "Terasa",
    Verfugung: "Fugiranje",
    "Putz / Maler": "Malter / moleraj",
    Abschluss: "Završni radovi",
    Abdecken: "Zakrivanje / zaštita",
    Reinigung: "Čišćenje",
    "Vorbereitung Beton": "Priprema betona",
    "Untergrund vorbereiten": "Priprema podloge",
    Grundierung: "Grundiranje",
    Spachteln: "Gletovanje",
    "Netz + Kleber": "Mrežica i ljepilo",
    Ausgleichsmasse: "Nivelacija",
    Estrich: "Estrih",
    "Estrich nur Dusche": "Estrih samo tuš",
    "Schleifen Boden": "Brušenje poda",
    "Trockenbau Decke abhängen": "Spušteni knauf plafon",
    "Trockenbau Wand": "Pregradni knauf zid",
    Vorwandinstallation: "Predzid instalacije",
    Revisionsklappe: "Reviziona vrata",
    "Badewanne einmauern": "Zidanje kade",
    "Träger montieren": "Montaža nosača",
    Vorbereitungsbeton: "Pripremni beton",
    "Abdichtung Boden": "Hidroizolacija poda",
    "Abdichtung Wand": "Hidroizolacija zida",
    "Abdichtung Dusche": "Hidroizolacija tuša",
    Dichtband: "Diht traka",
    Manschetten: "Manžetne",
    "Wandfliesen verlegen": "Postavljanje zidne keramike",
    "Bodenfliesen verlegen": "Postavljanje podne keramike",
    Sockelleisten: "Sokl",
    "Gehrung schneiden": "Gerung rezanje",
    "Schienen montieren": "Montaža lajsni",
    "Stufen verlegen": "Postavljanje stepenica",
    "Treppen sanieren": "Popravka stepenica",
    "Terrasse verlegen": "Postavljanje terase",
    "Stelzlager Terrasse": "Stelzlager terasa",
    "Kies Terrasse": "Šljunak na terasi",
    Drainagematte: "Drenažna membrana",
    Verfugen: "Fugiranje",
    Silikon: "Silikon",
    "Fuge reparieren": "Popravka fuga",
    "Silikon reparieren": "Popravka silikona",
    Edelputz: "Završni malter",
    Verputzen: "Malterisanje",
    Glätten: "Gletovanje",
    Malerarbeiten: "Moleraj",
    "Ausbesserung Maler": "Popravka moleraja",
    Feinreinigung: "Finalno čišćenje",
    "Mängel beseitigen": "Otklanjanje nedostataka",
    "Übergabe vorbereiten": "Priprema za primopredaju",
  },
  en: {
    Vorbereitung: "Preparation",
    Trockenbau: "Drywall",
    Abdichtung: "Waterproofing",
    Fliesenarbeiten: "Tiling work",
    Terrasse: "Terrace",
    Verfugung: "Grouting",
    "Putz / Maler": "Plastering / painting",
    Abschluss: "Finishing",
    Abdecken: "Cover / protect",
    Reinigung: "Cleaning",
    "Vorbereitung Beton": "Concrete preparation",
    "Untergrund vorbereiten": "Prepare substrate",
    Grundierung: "Priming",
    Spachteln: "Filling / skimming",
    "Netz + Kleber": "Mesh + adhesive",
    Ausgleichsmasse: "Levelling compound",
    Estrich: "Screed",
    "Estrich nur Dusche": "Screed only in shower",
    "Schleifen Boden": "Sand floor",
    "Trockenbau Decke abhängen": "Suspended drywall ceiling",
    "Trockenbau Wand": "Drywall partition",
    Vorwandinstallation: "Pre-wall installation",
    Revisionsklappe: "Inspection hatch",
    "Badewanne einmauern": "Box in bathtub",
    "Träger montieren": "Install supports",
    Vorbereitungsbeton: "Preparation concrete",
    "Abdichtung Boden": "Waterproof floor",
    "Abdichtung Wand": "Waterproof wall",
    "Abdichtung Dusche": "Waterproof shower",
    Dichtband: "Sealing tape",
    Manschetten: "Sealing collars",
    "Wandfliesen verlegen": "Lay wall tiles",
    "Bodenfliesen verlegen": "Lay floor tiles",
    Sockelleisten: "Skirting tiles",
    "Gehrung schneiden": "Cut mitres",
    "Schienen montieren": "Install profiles",
    "Stufen verlegen": "Tile steps",
    "Treppen sanieren": "Renovate stairs",
    "Terrasse verlegen": "Lay terrace",
    "Stelzlager Terrasse": "Terrace pedestals",
    "Kies Terrasse": "Terrace gravel",
    Drainagematte: "Drainage mat",
    Verfugen: "Grouting",
    Silikon: "Silicone",
    "Fuge reparieren": "Repair grout",
    "Silikon reparieren": "Repair silicone",
    Edelputz: "Decorative plaster",
    Verputzen: "Plastering",
    Glätten: "Smoothing",
    Malerarbeiten: "Painting",
    "Ausbesserung Maler": "Paint touch-up",
    Feinreinigung: "Final cleaning",
    "Mängel beseitigen": "Fix defects",
    "Übergabe vorbereiten": "Prepare handover",
  },
  uz: {
    Vorbereitung: "Tayyorlash",
    Trockenbau: "Gipsokarton ishlari",
    Abdichtung: "Gidroizolyatsiya",
    Fliesenarbeiten: "Plitka ishlari",
    Terrasse: "Terrasa",
    Verfugung: "Fugalash",
    "Putz / Maler": "Suvoq / bo‘yoq",
    Abschluss: "Yakuniy ishlar",
    Abdecken: "Yopish / himoyalash",
    Reinigung: "Tozalash",
    "Vorbereitung Beton": "Betonni tayyorlash",
    "Untergrund vorbereiten": "Asosni tayyorlash",
    Grundierung: "Gruntlash",
    Spachteln: "Shpaklyovka",
    "Netz + Kleber": "To‘r + yelim",
    Ausgleichsmasse: "Tekislash qorishmasi",
    Estrich: "Estrix",
    "Estrich nur Dusche": "Faqat dushda estrix",
    "Schleifen Boden": "Polni silliqlash",
    "Trockenbau Decke abhängen": "Osma gipsokarton shift",
    "Trockenbau Wand": "Gipsokarton devor",
    Vorwandinstallation: "Old devor installatsiyasi",
    Revisionsklappe: "Tekshiruv lyuki",
    "Badewanne einmauern": "Vannani devor bilan o‘rash",
    "Träger montieren": "Tayanchlarni o‘rnatish",
    Vorbereitungsbeton: "Tayyorlov betoni",
    "Abdichtung Boden": "Pol gidroizolyatsiyasi",
    "Abdichtung Wand": "Devor gidroizolyatsiyasi",
    "Abdichtung Dusche": "Dush gidroizolyatsiyasi",
    Dichtband: "Germetik lenta",
    Manschetten: "Germetik manjetlar",
    "Wandfliesen verlegen": "Devor plitkasini yotqizish",
    "Bodenfliesen verlegen": "Pol plitkasini yotqizish",
    Sockelleisten: "Plintus plitkalari",
    "Gehrung schneiden": "45° kesish",
    "Schienen montieren": "Profillarni o‘rnatish",
    "Stufen verlegen": "Zinalarga plitka yotqizish",
    "Treppen sanieren": "Zinani ta’mirlash",
    "Terrasse verlegen": "Terrasa yotqizish",
    "Stelzlager Terrasse": "Terrasa tayanchlari",
    "Kies Terrasse": "Terrasa shag‘ali",
    Drainagematte: "Drenaj mati",
    Verfugen: "Fugalash",
    Silikon: "Silikon",
    "Fuge reparieren": "Fugani ta’mirlash",
    "Silikon reparieren": "Silikonni ta’mirlash",
    Edelputz: "Dekorativ suvoq",
    Verputzen: "Suvoq qilish",
    Glätten: "Tekislash",
    Malerarbeiten: "Bo‘yoq ishlari",
    "Ausbesserung Maler": "Bo‘yoqni tuzatish",
    Feinreinigung: "Yakuniy tozalash",
    "Mängel beseitigen": "Kamchiliklarni bartaraf etish",
    "Übergabe vorbereiten": "Topshirishga tayyorlash",
  },
  cz: {
    Vorbereitung: "Příprava",
    Trockenbau: "Sádrokarton",
    Abdichtung: "Hydroizolace",
    Fliesenarbeiten: "Obkladačské práce",
    Terrasse: "Terasa",
    Verfugung: "Spárování",
    "Putz / Maler": "Omítky / malování",
    Abschluss: "Dokončovací práce",
    Abdecken: "Zakrytí / ochrana",
    Reinigung: "Čištění",
    "Vorbereitung Beton": "Příprava betonu",
    "Untergrund vorbereiten": "Příprava podkladu",
    Grundierung: "Penetrace",
    Spachteln: "Stěrkování",
    "Netz + Kleber": "Síťka + lepidlo",
    Ausgleichsmasse: "Vyrovnávací hmota",
    Estrich: "Potěr",
    "Estrich nur Dusche": "Potěr pouze ve sprše",
    "Schleifen Boden": "Broušení podlahy",
    "Trockenbau Decke abhängen": "Sádrokartonový podhled",
    "Trockenbau Wand": "Sádrokartonová příčka",
    Vorwandinstallation: "Předstěnová instalace",
    Revisionsklappe: "Revizní dvířka",
    "Badewanne einmauern": "Obezdění vany",
    "Träger montieren": "Montáž nosníků",
    Vorbereitungsbeton: "Přípravný beton",
    "Abdichtung Boden": "Hydroizolace podlahy",
    "Abdichtung Wand": "Hydroizolace stěny",
    "Abdichtung Dusche": "Hydroizolace sprchy",
    Dichtband: "Těsnicí páska",
    Manschetten: "Těsnicí manžety",
    "Wandfliesen verlegen": "Pokládka obkladů",
    "Bodenfliesen verlegen": "Pokládka dlažby",
    Sockelleisten: "Sokly",
    "Gehrung schneiden": "Řezání na pokos",
    "Schienen montieren": "Montáž profilů",
    "Stufen verlegen": "Obklad schodů",
    "Treppen sanieren": "Renovace schodiště",
    "Terrasse verlegen": "Pokládka terasy",
    "Stelzlager Terrasse": "Terasové terče",
    "Kies Terrasse": "Štěrk na terase",
    Drainagematte: "Drenážní rohož",
    Verfugen: "Spárování",
    Silikon: "Silikon",
    "Fuge reparieren": "Oprava spár",
    "Silikon reparieren": "Oprava silikonu",
    Edelputz: "Dekorativní omítka",
    Verputzen: "Omítání",
    Glätten: "Hlazení",
    Malerarbeiten: "Malířské práce",
    "Ausbesserung Maler": "Opravy malby",
    Feinreinigung: "Finální úklid",
    "Mängel beseitigen": "Odstranění vad",
    "Übergabe vorbereiten": "Příprava předání",
  },
};

const toolTranslations: any = {
  ba: {
    "Grundausstattung (immer vorhanden)": "Osnovni alat (uvijek prisutan)",
    "Schleifmaschine": "Mašina za brušenje",
    "Staubsauger": "Usisivač",
    "Multitool": "Multitul",
    "Bohrmaschine": "Bušilica",
    "Fliesenschneidmaschine 120 cm": "Mašina za keramiku 120 cm",
    "Wasserschneidmaschine": "Mašina na vodu",
    "Gehrungsschneider": "Mašina za gerovanje",
    "Akkuschrauber": "Aku šarafilica",
    "Hobelmaschine": "Hoblarica",
  },
  en: {
    "Grundausstattung (immer vorhanden)": "Basic tools (always available)",
    "Schleifmaschine": "Sanding machine",
    "Staubsauger": "Vacuum cleaner",
    "Multitool": "Multitool",
    "Bohrmaschine": "Drill",
    "Fliesenschneidmaschine 120 cm": "Tile cutter 120 cm",
    "Wasserschneidmaschine": "Wet tile saw",
    "Gehrungsschneider": "Miter cutter",
    "Akkuschrauber": "Cordless screwdriver",
    "Hobelmaschine": "Planer",
  },
  uz: {
    "Grundausstattung (immer vorhanden)": "Asosiy asboblar (har doim mavjud)",
    "Schleifmaschine": "Silliqlash mashinasi",
    "Staubsauger": "Changyutgich",
    "Multitool": "Multitul",
    "Bohrmaschine": "Drel",
    "Fliesenschneidmaschine 120 cm": "Plitka kesish mashinasi 120 cm",
    "Wasserschneidmaschine": "Suvli kesish mashinasi",
    "Gehrungsschneider": "Burchak kesish mashinasi",
    "Akkuschrauber": "Akkumulyatorli shurup buragich",
    "Hobelmaschine": "Randalash mashinasi",
  },
  cz: {
    "Grundausstattung (immer vorhanden)": "Základní vybavení (vždy k dispozici)",
    "Schleifmaschine": "Bruska",
    "Staubsauger": "Vysavač",
    "Multitool": "Multifunkční nářadí",
    "Bohrmaschine": "Vrtačka",
    "Fliesenschneidmaschine 120 cm": "Řezačka dlažby 120 cm",
    "Wasserschneidmaschine": "Vodní řezačka",
    "Gehrungsschneider": "Řezačka na pokos",
    "Akkuschrauber": "Aku šroubovák",
    "Hobelmaschine": "Hoblovačka",
  },
};

const translations: any = {
  de: {
    back: "Zurück zur Baustelle",
    title: "Arbeitsinfo",
    task: "Arbeitsauftrag",
    undergrund: "Untergrundvorbereitung",
    estrich: "Estrich",
    abdichtung: "Abdichtung",
    glue: "Fliesenkleber",
    rails: "Schienen",
    fugen: "Fugen",
    silikon: "Silikon / Acryl",
    tiles: "Fliesen",
    tool: "Werkzeug",
    files: "Bilder & Dokumente",
    notes: "Zusätzliche Hinweise",

    addTask: "Arbeitsauftrag hinzufügen",
    saveTask: "Arbeitsauftrag speichern",
    taskDescription: "Arbeitsauftrag / Beschreibung",
    quickSelection: "Schnellauswahl Arbeiten",
    allRooms: "Allgemein / keine Raumzuordnung",
    noTasks: "Keine Arbeitsaufträge vorhanden.",

    addMaterial: "Material hinzufügen",
    saveSelected: "Ausgewählte speichern",
    noMaterial: "Kein Material vorhanden.",
    quantity: "Menge",

    addTiles: "Fliesen hinzufügen",
    saveTiles: "Fliesen speichern",
    tileName: "Fliesenname",
    tileStorage: "Lager / Lagerplatz",
    roomsForTile: "Räume für diese Fliesen",
    noTiles: "Keine Fliesen vorhanden.",
    noRooms: "Keine Räume vorhanden.",
    storage: "Lager",
    rooms: "Räume",
    notConnected: "Mit keinem Raum verbunden.",

    addTools: "Werkzeug hinzufügen",
    saveTools: "Werkzeug speichern",
    noTools: "Kein Werkzeug vorhanden.",
    standardTool: "Grundausstattung (immer vorhanden)",

    addFile: "Bild / Dokument hinzufügen",
    saveFile: "Datei speichern",
    fileTitle: "Titel / Beschreibung",
    chooseFile: "Datei auswählen",
    noFiles: "Keine Bilder oder Dokumente vorhanden.",

    addNote: "Hinweis hinzufügen",
    saveNote: "Hinweis speichern",
    noteText: "Hinweis / Beschreibung",
    noNotes: "Keine Hinweise vorhanden.",

    close: "Schließen",
    delete: "Löschen",
  },
  ba: {
    back: "Nazad na Baustelle",
    title: "Radne informacije",
    task: "Radni nalog",
    undergrund: "Priprema podloge",
    estrich: "Estrich",
    abdichtung: "Hidroizolacija",
    glue: "Ljepilo za keramiku",
    rails: "Lajsne / Schienen",
    fugen: "Fuge",
    silikon: "Silikon / Akril",
    tiles: "Keramika",
    tool: "Alat",
    files: "Slike i dokumenti",
    notes: "Dodatne napomene",

    addTask: "Dodaj radni nalog",
    saveTask: "Sačuvaj radni nalog",
    taskDescription: "Radni nalog / opis",
    quickSelection: "Brzi izbor poslova",
    allRooms: "Općenito / bez prostorije",
    noTasks: "Još nema radnih zadataka.",

    addMaterial: "Dodaj materijal",
    saveSelected: "Sačuvaj odabrano",
    noMaterial: "Još nema materijala.",
    quantity: "Količina",

    addTiles: "Dodaj keramiku",
    saveTiles: "Sačuvaj keramiku",
    tileName: "Naziv keramike",
    tileStorage: "Lager / mjesto u lageru",
    roomsForTile: "Prostorije za ovu keramiku",
    noTiles: "Još nema keramike.",
    noRooms: "Nema prostorija.",
    storage: "Lager",
    rooms: "Prostorije",
    notConnected: "Nije povezana sa prostorijom.",

    addTools: "Dodaj alat",
    saveTools: "Sačuvaj alat",
    noTools: "Još nema alata.",
    standardTool: "Osnovni alat (uvijek prisutan)",

    addFile: "Dodaj sliku / dokument",
    saveFile: "Sačuvaj fajl",
    fileTitle: "Naziv / opis",
    chooseFile: "Izaberi fajl",
    noFiles: "Još nema slika ili dokumenata.",

    addNote: "Dodaj napomenu",
    saveNote: "Sačuvaj napomenu",
    noteText: "Napomena / opis",
    noNotes: "Još nema napomena.",

    close: "Zatvori",
    delete: "Obriši",
  },
  en: {
    back: "Back to site",
    title: "Work Info",
    task: "Work order",
    undergrund: "Substrate preparation",
    estrich: "Screed",
    abdichtung: "Waterproofing",
    glue: "Tile adhesive",
    rails: "Profiles / rails",
    fugen: "Grout",
    silikon: "Silicone / acrylic",
    tiles: "Tiles",
    tool: "Tools",
    files: "Images & documents",
    notes: "Additional notes",

    addTask: "Add work order",
    saveTask: "Save work order",
    taskDescription: "Work order / description",
    quickSelection: "Quick work selection",
    allRooms: "General / no room",
    noTasks: "No work orders yet.",

    addMaterial: "Add material",
    saveSelected: "Save selected",
    noMaterial: "No material yet.",
    quantity: "Quantity",

    addTiles: "Add tiles",
    saveTiles: "Save tiles",
    tileName: "Tile name",
    tileStorage: "Storage / warehouse place",
    roomsForTile: "Rooms for these tiles",
    noTiles: "No tiles yet.",
    noRooms: "No rooms available.",
    storage: "Storage",
    rooms: "Rooms",
    notConnected: "Not connected to any room.",

    addTools: "Add tools",
    saveTools: "Save tools",
    noTools: "No tools yet.",
    standardTool: "Basic tools (always available)",

    addFile: "Add image / document",
    saveFile: "Save file",
    fileTitle: "Title / description",
    chooseFile: "Choose file",
    noFiles: "No images or documents yet.",

    addNote: "Add note",
    saveNote: "Save note",
    noteText: "Note / description",
    noNotes: "No notes yet.",

    close: "Close",
    delete: "Delete",
  },
  uz: {
    back: "Obyektga qaytish",
    title: "Ish ma’lumoti",
    task: "Ish topshirig‘i",
    undergrund: "Asosni tayyorlash",
    estrich: "Estrix",
    abdichtung: "Gidroizolyatsiya",
    glue: "Plitka yelimi",
    rails: "Profil / shina",
    fugen: "Fuga",
    silikon: "Silikon / akril",
    tiles: "Plitka",
    tool: "Asboblar",
    files: "Rasmlar va hujjatlar",
    notes: "Qo‘shimcha eslatmalar",

    addTask: "Ish topshirig‘i qo‘shish",
    saveTask: "Ish topshirig‘ini saqlash",
    taskDescription: "Ish topshirig‘i / tavsif",
    quickSelection: "Tez ish tanlash",
    allRooms: "Umumiy / xona yo‘q",
    noTasks: "Hali ish topshirig‘i yo‘q.",

    addMaterial: "Material qo‘shish",
    saveSelected: "Tanlanganlarni saqlash",
    noMaterial: "Hali material yo‘q.",
    quantity: "Miqdor",

    addTiles: "Plitka qo‘shish",
    saveTiles: "Plitkani saqlash",
    tileName: "Plitka nomi",
    tileStorage: "Ombor / joylashuv",
    roomsForTile: "Bu plitka uchun xonalar",
    noTiles: "Hali plitka yo‘q.",
    noRooms: "Xonalar yo‘q.",
    storage: "Ombor",
    rooms: "Xonalar",
    notConnected: "Hech qaysi xonaga bog‘lanmagan.",

    addTools: "Asbob qo‘shish",
    saveTools: "Asboblarni saqlash",
    noTools: "Hali asbob yo‘q.",
    standardTool: "Asosiy asboblar (har doim mavjud)",

    addFile: "Rasm / hujjat qo‘shish",
    saveFile: "Faylni saqlash",
    fileTitle: "Nomi / tavsif",
    chooseFile: "Fayl tanlash",
    noFiles: "Hali rasm yoki hujjat yo‘q.",

    addNote: "Eslatma qo‘shish",
    saveNote: "Eslatmani saqlash",
    noteText: "Eslatma / tavsif",
    noNotes: "Hali eslatma yo‘q.",

    close: "Yopish",
    delete: "O‘chirish",
  },

  cz: {
    back: "Zpět na stavbu",
    title: "Pracovní informace",
    task: "Pracovní úkol",
    undergrund: "Příprava podkladu",
    estrich: "Potěr",
    abdichtung: "Hydroizolace",
    glue: "Lepidlo na dlažbu",
    rails: "Profily / lišty",
    fugen: "Spárování",
    silikon: "Silikon / akryl",
    tiles: "Dlažba / obklady",
    tool: "Nářadí",
    files: "Obrázky a dokumenty",
    notes: "Další poznámky",

    addTask: "Přidat pracovní úkol",
    saveTask: "Uložit pracovní úkol",
    taskDescription: "Pracovní úkol / popis",
    quickSelection: "Rychlý výběr prací",
    allRooms: "Obecně / bez přiřazení místnosti",
    noTasks: "Nejsou žádné pracovní úkoly.",

    addMaterial: "Přidat materiál",
    saveSelected: "Uložit vybrané",
    noMaterial: "Není žádný materiál.",
    quantity: "Množství",

    addTiles: "Přidat dlažbu / obklady",
    saveTiles: "Uložit dlažbu / obklady",
    tileName: "Název dlažby / obkladu",
    tileStorage: "Sklad / místo ve skladu",
    roomsForTile: "Místnosti pro tuto dlažbu / obklad",
    noTiles: "Nejsou žádné dlaždice / obklady.",
    noRooms: "Nejsou žádné místnosti.",
    storage: "Sklad",
    rooms: "Místnosti",
    notConnected: "Není přiřazeno k žádné místnosti.",

    addTools: "Přidat nářadí",
    saveTools: "Uložit nářadí",
    noTools: "Není žádné nářadí.",
    standardTool: "Základní vybavení (vždy k dispozici)",

    addFile: "Přidat obrázek / dokument",
    saveFile: "Uložit soubor",
    fileTitle: "Název / popis",
    chooseFile: "Vybrat soubor",
    noFiles: "Nejsou žádné obrázky ani dokumenty.",

    addNote: "Přidat poznámku",
    saveNote: "Uložit poznámku",
    noteText: "Poznámka / popis",
    noNotes: "Nejsou žádné poznámky.",

    close: "Zavřít",
    delete: "Smazat",
  },
};

export default function ArbeitsinfoPage() {
  const params = useParams();
  const baustelleId = String(params.id);

  const [workerRole, setWorkerRole] = useState("");
  const [lang, setLang] = useState("de");

  const [rooms, setRooms] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [catalogMaterials, setCatalogMaterials] = useState<any[]>([]);
  const [arbeitsMaterials, setArbeitsMaterials] = useState<any[]>([]);

  const [tiles, setTiles] = useState<any[]>([]);
  const [tileRooms, setTileRooms] = useState<any[]>([]);
  const [tools, setTools] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskRoomId, setTaskRoomId] = useState("");
  const [taskDescription, setTaskDescription] = useState("");

  const [openMaterialForms, setOpenMaterialForms] = useState<any>({});
  const [selectedMaterials, setSelectedMaterials] = useState<any>({});
  const [materialQuantities, setMaterialQuantities] = useState<any>({});

  const [showTilesForm, setShowTilesForm] = useState(false);
  const [tileName, setTileName] = useState("");
  const [tileStorage, setTileStorage] = useState("");
  const [tileQuantity, setTileQuantity] = useState("");
  const [tileUnit, setTileUnit] = useState("m²");
  const [selectedRooms, setSelectedRooms] = useState<string[]>([]);

  const [showToolsForm, setShowToolsForm] = useState(false);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [toolQuantities, setToolQuantities] = useState<any>({});

  const [showFileForm, setShowFileForm] = useState(false);
  const [fileTitle, setFileTitle] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [savingFiles, setSavingFiles] = useState(false);
  const [fileProgress, setFileProgress] = useState("");
  const [fileMessage, setFileMessage] = useState("");
  const fileUploadLock = useRef(false);

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteText, setNoteText] = useState("");

  useNativeBack(() => {
    if (fileUploadLock.current) return true;
    if (showFileForm) { setShowFileForm(false); return true; }
    if (showNoteForm) { setShowNoteForm(false); return true; }
    if (showToolsForm) { setShowToolsForm(false); return true; }
    if (showTilesForm) { setShowTilesForm(false); return true; }
    if (showTaskForm) { setShowTaskForm(false); return true; }
    const openKeys = Object.keys(openMaterialForms).filter(key => openMaterialForms[key]);
    const key = openKeys[openKeys.length - 1];
    if (key) { setOpenMaterialForms((previous: any) => ({...previous,[key]:false})); return true; }
    return false;
  });

  const t = translations[lang] || translations.de;
  const isAdmin = workerRole === "admin";
  const fileUi = attachmentUi[lang as keyof typeof attachmentUi] || attachmentUi.de;
    useEffect(() => {
    const role = localStorage.getItem("worker_role") || "worker";
    const savedLang = localStorage.getItem("lang") || "de";

    setWorkerRole(role);
    setLang(savedLang);

    loadAll();
  }, []);

  async function loadAll() {
    await loadRooms();
    await loadTasks();
    await loadCatalog();
    await loadArbeitsMaterials();
    await loadTiles();
    await loadTools();
    await loadFiles();
    await loadNotes();
  }

  function getMaterialName(material: any) {
    if (!material) return "";

    if (lang === "de") return material.naziv_de || material.naziv;
    if (lang === "ba") return material.naziv_ba || material.naziv_de || material.naziv;
    if (lang === "en") return material.naziv_en || material.naziv_de || material.naziv;
    if (lang === "uz") return material.naziv_uz || material.naziv_de || material.naziv;
    if (lang === "cz") return material.naziv_cz || material.naziv_cs || material.naziv_de || material.naziv;

    return material.naziv_de || material.naziv;
  }

  function translateTaskText(text: string) {
    if (lang === "de") return text;

    const dict = taskTranslations[lang];
    if (!dict) return text;

    let result = text;

    Object.entries(dict)
      .sort(([a], [b]) => b.length - a.length)
      .forEach(([deText, translatedText]) => {
        result = result.replaceAll(deText, String(translatedText));
      });

    return result;
  }

  function translateTool(toolName: string) {
    if (lang === "de") return toolName;

    const dict = toolTranslations[lang];
    if (!dict) return toolName;

    return dict[toolName] || toolName;
  }

  async function loadRooms() {
    const { data, error } = await supabase
      .from("prostorije")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (error) {
      alert("Fehler beim Laden der Räume: " + error.message);
      return;
    }

    setRooms(data || []);
  }

  async function loadTasks() {
    const { data, error } = await supabase
      .from("arbeitsinfo_tasks")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (error) {
      alert("Fehler beim Laden der Arbeitsaufträge: " + error.message);
      return;
    }

    setTasks(data || []);
  }

  async function loadCatalog() {
    const { data: groupsData, error: groupsError } = await supabase
      .from("material_groups")
      .select("*")
      .order("id", { ascending: true });

    if (groupsError) {
      alert("Fehler beim Laden der Materialgruppen: " + groupsError.message);
      return;
    }

    const { data: materialsData, error: materialsError } = await supabase
      .from("materials")
      .select("*")
      .order("id", { ascending: true });

    if (materialsError) {
      alert("Fehler beim Laden der Materialien: " + materialsError.message);
      return;
    }

    setGroups(groupsData || []);
    setCatalogMaterials(materialsData || []);
  }

  async function loadArbeitsMaterials() {
    const { data, error } = await supabase
      .from("arbeitsinfo_materials")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (error) {
      alert("Fehler beim Laden der Arbeitsinfo Materialien: " + error.message);
      return;
    }

    setArbeitsMaterials(data || []);
  }

  async function loadTiles() {
    const { data: tilesData, error: tilesError } = await supabase
      .from("arbeitsinfo_tiles")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (tilesError) {
      alert("Fehler beim Laden der Fliesen: " + tilesError.message);
      return;
    }

    setTiles(tilesData || []);

    const { data: roomsData, error: roomsError } = await supabase
      .from("arbeitsinfo_tile_rooms")
      .select("*");

    if (roomsError) {
      alert("Fehler beim Laden der Fliesen-Räume: " + roomsError.message);
      return;
    }

    setTileRooms(roomsData || []);
  }

  async function loadTools() {
    const { data, error } = await supabase
      .from("arbeitsinfo_tools")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (error) {
      alert("Fehler beim Laden der Werkzeuge: " + error.message);
      return;
    }

    setTools(data || []);
  }

  async function loadFiles() {
    const { data, error } = await supabase
      .from("arbeitsinfo_files")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (error) {
      alert("Fehler beim Laden der Dateien: " + error.message);
      return;
    }

    setFiles(data || []);
  }

  async function loadNotes() {
    const { data, error } = await supabase
      .from("arbeitsinfo_notes")
      .select("*")
      .eq("baustelle_id", baustelleId)
      .order("id", { ascending: true });

    if (error) {
      alert("Fehler beim Laden der Hinweise: " + error.message);
      return;
    }

    setNotes(data || []);
  }

  function getGroupByName(groupName: string) {
    return groups.find((group) => group.naziv === groupName);
  }

  function getCatalogMaterialsForGroup(groupName: string) {
    const group = getGroupByName(groupName);
    if (!group) return [];

    return catalogMaterials.filter(
      (material) => Number(material.group_id) === Number(group.id)
    );
  }

  function getArbeitsMaterialsForGroup(groupName: string) {
    const group = getGroupByName(groupName);
    if (!group) return [];

    return arbeitsMaterials.filter(
      (item) => Number(item.group_id) === Number(group.id)
    );
  }

  function getCatalogMaterialById(materialId: any) {
    return catalogMaterials.find(
      (material) => Number(material.id) === Number(materialId)
    );
  }

  function addQuickWork(workName: string) {
    const line = `- ${workName}`;
    const currentText = taskDescription.trim();

    if (currentText.includes(line)) return;

    setTaskDescription(currentText ? `${currentText}\n${line}` : line);
  }

  async function notifyArbeitsinfo(table: string, ids: Array<string|number>) {
    if (!ids.length) return;
    try {
      const response=await fetch("/api/notification-events",{
        method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({table,ids:ids.map(String)}),keepalive:true
      });
      if(!response.ok) console.warn("Arbeitsinfo notification not dispatched",response.status);
    } catch { console.warn("Arbeitsinfo notification unavailable"); }
  }

  async function addTask() {
    if (!taskDescription.trim()) {
      alert("Bitte Arbeitsauftrag eingeben.");
      return;
    }

    const { data: savedTask, error } = await supabase.from("arbeitsinfo_tasks").insert({
      baustelle_id: Number(baustelleId),
      room_id: taskRoomId ? Number(taskRoomId) : null,
      opis: taskDescription,
    }).select("id");

    if (error) {
      alert("Fehler beim Speichern: " + error.message);
      return;
    }

    void notifyArbeitsinfo("arbeitsinfo_tasks",(savedTask??[]).map(r=>r.id));
    setTaskRoomId("");
    setTaskDescription("");
    setShowTaskForm(false);
    loadTasks();
  }

  async function deleteTask(taskId: number) {
    const ok = confirm("Möchten Sie diesen Arbeitsauftrag wirklich löschen?");
    if (!ok) return;

    const { error } = await supabase
      .from("arbeitsinfo_tasks")
      .delete()
      .eq("id", taskId);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
      return;
    }

    loadTasks();
  }

  function getRoomName(roomId: any) {
    if (!roomId) return t.allRooms;

    const room = rooms.find((item) => Number(item.id) === Number(roomId));
    return room?.naziv || room?.name || "Raum";
  }

  function toggleMaterial(moduleKey: string, materialId: string) {
    const current = selectedMaterials[moduleKey] || [];

    if (current.includes(materialId)) {
      setSelectedMaterials({
        ...selectedMaterials,
        [moduleKey]: current.filter((id: string) => id !== materialId),
      });
    } else {
      setSelectedMaterials({
        ...selectedMaterials,
        [moduleKey]: [...current, materialId],
      });
    }
  }

  function setMaterialQuantity(moduleKey: string, materialId: string, value: string) {
    setMaterialQuantities({
      ...materialQuantities,
      [`${moduleKey}_${materialId}`]: value,
    });
  }

  async function saveSelectedMaterials(moduleKey: string, groupName: string) {
    const selected = selectedMaterials[moduleKey] || [];

    if (selected.length === 0) {
      alert("Bitte Material auswählen.");
      return;
    }

    const rows = selected.map((materialId: string) => {
      const material = getCatalogMaterialById(materialId);

      return {
        baustelle_id: Number(baustelleId),
        material_id: Number(materialId),
        group_id: Number(material?.group_id),
        quantity: materialQuantities[`${moduleKey}_${materialId}`] || "",
      };
    });

    const { data: savedMaterials,error } = await supabase.from("arbeitsinfo_materials").insert(rows).select("id");

    if (error) {
      alert("Fehler beim Speichern der Materialien: " + error.message);
      return;
    }

    void notifyArbeitsinfo("arbeitsinfo_materials",(savedMaterials??[]).map(r=>r.id));
    setSelectedMaterials({
      ...selectedMaterials,
      [moduleKey]: [],
    });

    const newQuantities = { ...materialQuantities };
    selected.forEach((materialId: string) => {
      delete newQuantities[`${moduleKey}_${materialId}`];
    });

    setMaterialQuantities(newQuantities);
    setOpenMaterialForms({ ...openMaterialForms, [moduleKey]: false });
    loadArbeitsMaterials();
  }

  async function deleteArbeitsMaterial(id: number) {
    const ok = confirm("Möchten Sie dieses Material wirklich löschen?");
    if (!ok) return;

    const { error } = await supabase
      .from("arbeitsinfo_materials")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
      return;
    }

    loadArbeitsMaterials();
  }

  function toggleRoom(roomId: string) {
    if (selectedRooms.includes(roomId)) {
      setSelectedRooms(selectedRooms.filter((id) => id !== roomId));
    } else {
      setSelectedRooms([...selectedRooms, roomId]);
    }
  }

  async function addTiles() {
    if (!tileName.trim()) {
      alert("Bitte Fliesenname eingeben.");
      return;
    }

    const { data: tileData, error: tileError } = await supabase
      .from("arbeitsinfo_tiles")
      .insert({
        baustelle_id: Number(baustelleId),
        naziv: tileName,
        lager: tileStorage,
        kolicina: tileQuantity,
        jedinica: tileUnit,
      })
      .select()
      .single();

    if (tileError) {
      alert("Fehler beim Speichern der Fliesen: " + tileError.message);
      return;
    }

    if (selectedRooms.length > 0) {
      const rows = selectedRooms.map((roomId) => ({
        tile_id: tileData.id,
        room_id: Number(roomId),
      }));

      const { error } = await supabase
        .from("arbeitsinfo_tile_rooms")
        .insert(rows);

      if (error) {
        alert("Fliesen gespeichert, aber Räume nicht: " + error.message);
      }
    }

    void notifyArbeitsinfo("arbeitsinfo_tiles",[tileData.id]);
    setTileName("");
    setTileStorage("");
    setTileQuantity("");
    setTileUnit("m²");
    setSelectedRooms([]);
    setShowTilesForm(false);
    loadTiles();
  }

  async function deleteTiles(tileId: number) {
    const ok = confirm("Möchten Sie diese Fliesen wirklich löschen?");
    if (!ok) return;

    await supabase.from("arbeitsinfo_tile_rooms").delete().eq("tile_id", tileId);

    const { error } = await supabase
      .from("arbeitsinfo_tiles")
      .delete()
      .eq("id", tileId);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
      return;
    }

    loadTiles();
  }

  function getRoomsForTile(tileId: number) {
    const relationRows = tileRooms.filter((item) => item.tile_id === tileId);
    const roomIds = relationRows.map((item) => Number(item.room_id));

    return rooms.filter((room) => roomIds.includes(Number(room.id)));
  }
    function toggleTool(toolName: string) {
    if (selectedTools.includes(toolName)) {
      setSelectedTools(selectedTools.filter((item) => item !== toolName));
    } else {
      setSelectedTools([...selectedTools, toolName]);
    }
  }

  async function saveTools() {
    if (selectedTools.length === 0) {
      alert("Bitte Werkzeug auswählen.");
      return;
    }

    const rows = selectedTools.map((toolName) => ({
      baustelle_id: Number(baustelleId),
      naziv: toolName,
      kolicina: toolQuantities[toolName] || "",
    }));

    const { data: savedTools,error } = await supabase.from("arbeitsinfo_tools").insert(rows).select("id");

    if (error) {
      alert("Fehler beim Speichern der Werkzeuge: " + error.message);
      return;
    }

    void notifyArbeitsinfo("arbeitsinfo_tools",(savedTools??[]).map(r=>r.id));
    setSelectedTools([]);
    setToolQuantities({});
    setShowToolsForm(false);
    loadTools();
  }

  async function deleteTool(id: number) {
    const ok = confirm("Möchten Sie dieses Werkzeug wirklich löschen?");
    if (!ok) return;

    const { error } = await supabase.from("arbeitsinfo_tools").delete().eq("id", id);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
      return;
    }

    loadTools();
  }

  function isHeicFile(file: File) {
    const name = file.name.toLowerCase();
    return (
      name.endsWith(".heic") ||
      name.endsWith(".heif") ||
      /^image\/hei[cf]/i.test(file.type)
    );
  }

  function isImageFile(fileItem: any) {
    const type = String(fileItem.file_type || "").toLowerCase();
    const url = String(fileItem.file_url || "").toLowerCase();
    const title = String(fileItem.title || "").toLowerCase();

    if (type === "application/pdf" || url.endsWith(".pdf")) return false;

    if (type.startsWith("image/") && !type.includes("heic") && !type.includes("heif")) {
      return true;
    }

    return (
      url.endsWith(".jpg") ||
      url.endsWith(".jpeg") ||
      url.endsWith(".png") ||
      url.endsWith(".webp") ||
      url.endsWith(".gif") ||
      title.endsWith(".jpg") ||
      title.endsWith(".jpeg") ||
      title.endsWith(".png") ||
      title.endsWith(".webp") ||
      title.endsWith(".gif")
    );
  }

  async function handleSelectedFiles(list: FileList | null) {
    if (!isAdmin || fileUploadLock.current || !list?.length) return;
    const captured = await capturePickedFiles(Array.from(list));
    if (captured.errors.length) setFileMessage(captured.errors.join("\n"));
    const incoming = captured.files;
    setFileMessage("");
    setSelectedFiles(previous => {
      const key = (file: File) => [file.name, file.size, file.lastModified].join(":");
      const seen = new Set(previous.map(key));
      return [...previous, ...incoming.filter(file => {
        const id = key(file);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      })];
    });
  }

  async function prepareAttachment(file: File): Promise<File> {
    if (!file.size) throw new Error(fileUi.empty);
    if (isHeicFile(file)) {
      const { heicTo } = await import("heic-to");
      const blob = await heicTo({ blob: file, type: "image/jpeg", quality: 0.95 });
      if (!(blob instanceof Blob) || !blob.size) throw new Error("HEIC → JPEG");
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
    }
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const types: Record<string, string> = { jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png", webp:"image/webp", gif:"image/gif", pdf:"application/pdf" };
    const type = types[ext];
    if (!type || (file.type && file.type !== "application/octet-stream" && file.type !== type)) {
      throw new Error(fileUi.unsupported);
    }
    return file.type === type ? file : new File([file], file.name, { type });
  }

  async function saveFiles() {
    if (!isAdmin || fileUploadLock.current || !selectedFiles.length) return;
    fileUploadLock.current = true;
    setSavingFiles(true);
    setFileMessage("");
    const batch = [...selectedFiles];
    const description = fileTitle.trim();
    const failed: { index: number; file: File; error: string }[] = [];
    let saved = 0;
    const savedFileIds: Array<string|number> = [];
    let completed = 0;
    let next = 0;
    let preparation: Promise<void> = Promise.resolve();
    setFileProgress(`0/${batch.length}`);

    async function uploadOne(index: number) {
      const original = batch[index];
      let filePath = "";
      let publicUrl = "";
      let uploaded = false;
      try {
        // Decode HEIC serially on phones while allowing up to three transfers.
        const prepared = preparation.then(() => prepareAttachment(original));
        preparation = prepared.then(() => undefined, () => undefined);
        const file = await prepared;
        const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        filePath = `${baustelleId}/${Date.now()}-${crypto.randomUUID()}-${cleanName}`;
        const { error: uploadError } = await supabase.storage
          .from("arbeitsinfo-files")
          .upload(filePath, file, { cacheControl: "3600", upsert: false, contentType: file.type });
        if (uploadError) throw uploadError;
        uploaded = true;
        publicUrl = supabase.storage.from("arbeitsinfo-files").getPublicUrl(filePath).data.publicUrl;
        const { data: savedFile,error: insertError } = await supabase.from("arbeitsinfo_files").insert({
          baustelle_id: Number(baustelleId),
          title: description ? (batch.length === 1 ? description : `${description} – ${original.name}`) : original.name,
          file_url: publicUrl,
          file_type: file.type,
        }).select("id");
        if (insertError) throw insertError;
        savedFileIds.push(...(savedFile??[]).map(r=>r.id));
        saved++;
      } catch (error) {
        if (uploaded && publicUrl) {
          try {
            const { data: existing, error: lookupError } = await supabase
              .from("arbeitsinfo_files").select("id").eq("baustelle_id", baustelleId).eq("file_url", publicUrl).limit(1);
            if (!lookupError && existing?.length) { savedFileIds.push(...existing.map(r=>r.id));saved++; return; }
            if (!lookupError) await supabase.storage.from("arbeitsinfo-files").remove([filePath]);
          } catch { /* Keep the stored file when the database response is uncertain. */ }
        }
        failed.push({ index, file: original, error: original.name + ": " + (error instanceof Error ? error.message : String((error as {message?:string})?.message || error)) });
      } finally {
        completed++;
        setFileProgress(`${completed}/${batch.length}`);
      }
    }

    try {
      const worker = async () => {
        while (next < batch.length) await uploadOne(next++);
      };
      await Promise.all(Array.from({ length: Math.min(3, batch.length) }, () => worker()));
      failed.sort((a,b) => a.index-b.index);
      setSelectedFiles(failed.map(item => item.file));
      setFileMessage(`${saved}/${batch.length} · ${fileUi.saved}` + (failed.length ? "\n" + failed.map(item=>item.error).join("\n") : ""));
      if (!failed.length) setFileTitle("");
      if (saved) { void notifyArbeitsinfo("arbeitsinfo_files",savedFileIds); await loadFiles(); }
    } finally {
      setFileProgress("");
      setSavingFiles(false);
      fileUploadLock.current = false;
    }
  }

  async function deleteFile(id: number) {
    const ok = confirm("Möchten Sie diese Datei wirklich löschen?");
    if (!ok) return;

    const { error } = await supabase.from("arbeitsinfo_files").delete().eq("id", id);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
      return;
    }

    loadFiles();
  }

  async function saveNote() {
    if (!noteText.trim()) {
      alert("Bitte Hinweis eingeben.");
      return;
    }

    const { data: savedNote,error } = await supabase.from("arbeitsinfo_notes").insert({
      baustelle_id: Number(baustelleId),
      opis: noteText,
    }).select("id");

    if (error) {
      alert("Fehler beim Speichern des Hinweises: " + error.message);
      return;
    }

    void notifyArbeitsinfo("arbeitsinfo_notes",(savedNote??[]).map(r=>r.id));
    setNoteText("");
    setShowNoteForm(false);
    loadNotes();
  }

  async function deleteNote(id: number) {
    const ok = confirm("Möchten Sie diesen Hinweis wirklich löschen?");
    if (!ok) return;

    const { error } = await supabase.from("arbeitsinfo_notes").delete().eq("id", id);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
      return;
    }

    loadNotes();
  }

  function renderMaterialModule(moduleItem: any) {
    const title = t[moduleItem.titleKey];
    const catalog = getCatalogMaterialsForGroup(moduleItem.groupName);
    const saved = getArbeitsMaterialsForGroup(moduleItem.groupName);
    const isOpen = openMaterialForms[moduleItem.key] || false;
    const selected = selectedMaterials[moduleItem.key] || [];

    return (
      <div style={sectionStyle} key={moduleItem.key}>
        <div style={sectionHeaderStyle}>
          <h2 style={sectionTitleStyle}>
            {moduleItem.icon} {title}
          </h2>

          {isAdmin && (
            <button
              onClick={() =>
                setOpenMaterialForms({
                  ...openMaterialForms,
                  [moduleItem.key]: !isOpen,
                })
              }
              style={buttonStyle}
            >
              {isOpen ? t.close : t.addMaterial}
            </button>
          )}
        </div>

        {isOpen && isAdmin && (
          <div style={formStyle}>
            {catalog.length === 0 ? (
              <p style={emptyStyle}>Keine Materialien in dieser Gruppe.</p>
            ) : (
              <div style={multiSelectStyle}>
                {catalog.map((material) => {
                  const checked = selected.includes(String(material.id));

                  return (
                    <div key={material.id} style={multiRowStyle}>
                      <label style={checkBoxLabelStyle}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleMaterial(moduleItem.key, String(material.id))
                          }
                        />
                        {getMaterialName(material)} ({material.jedinica})
                      </label>

                      {checked && (
                        <input
                          value={
                            materialQuantities[
                              `${moduleItem.key}_${material.id}`
                            ] || ""
                          }
                          onChange={(e) =>
                            setMaterialQuantity(
                              moduleItem.key,
                              String(material.id),
                              e.target.value
                            )
                          }
                          placeholder={t.quantity}
                          style={smallInputStyle}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <button
              onClick={() =>
                saveSelectedMaterials(moduleItem.key, moduleItem.groupName)
              }
              style={saveButtonStyle}
            >
              {t.saveSelected}
            </button>
          </div>
        )}

        {saved.length === 0 ? (
          <p style={emptyStyle}>{t.noMaterial}</p>
        ) : (
          <div style={listStyle}>
            {saved.map((item) => {
              const material = getCatalogMaterialById(item.material_id);

              return (
                <div key={item.id} style={cardStyle}>
                  <h3 style={cardTitleStyle}>{getMaterialName(material)}</h3>

                  <p>
                    <strong>{t.quantity}:</strong>{" "}
                    {item.quantity || item.kolicina || ""}{" "}
                    {material?.jedinica || ""}
                  </p>

                  {isAdmin && (
                    <button
                      onClick={() => deleteArbeitsMaterial(item.id)}
                      style={deleteButtonStyle}
                    >
                      {t.delete}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <main style={mainStyle}>
      <Link href={`/baustellen/${baustelleId}`} style={backLinkStyle}>
        ← {t.back}
      </Link>

      <h1 style={titleStyle}>{t.title}</h1>

      {[
        { key: "tasks", populated: tasks.length > 0, node: (
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <h2 style={sectionTitleStyle}>📋 {t.task}</h2>

          {isAdmin && (
            <button
              onClick={() => setShowTaskForm(!showTaskForm)}
              style={buttonStyle}
            >
              {showTaskForm ? t.close : t.addTask}
            </button>
          )}
        </div>

        {showTaskForm && isAdmin && (
          <div style={formStyle}>
            <select
              value={taskRoomId}
              onChange={(e) => setTaskRoomId(e.target.value)}
              style={inputStyle}
            >
              <option value="">{t.allRooms}</option>

              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.naziv || room.name || "Raum"}
                </option>
              ))}
            </select>

            <h3 style={smallTitleStyle}>{t.quickSelection}</h3>

            <div style={quickCategoryWrapStyle}>
              {workCategories.map((category) => (
                <div key={category.title} style={quickCategoryStyle}>
                  <h4 style={quickCategoryTitleStyle}>{translateTaskText(category.title)}</h4>

                  <div style={quickButtonWrapStyle}>
                    {category.items.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => addQuickWork(item)}
                        style={quickButtonStyle}
                      >
                        {translateTaskText(item)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <textarea
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder={t.taskDescription}
              style={textareaStyle}
            />

            <button onClick={addTask} style={saveButtonStyle}>
              {t.saveTask}
            </button>
          </div>
        )}

        {tasks.length === 0 ? (
          <p style={emptyStyle}>{t.noTasks}</p>
        ) : (
          <div style={listStyle}>
            {tasks.map((taskItem) => (
              <div key={taskItem.id} style={cardStyle}>
                <h3 style={cardTitleStyle}>{getRoomName(taskItem.room_id)}</h3>

                <p style={textBlockStyle}>
                  {translateTaskText(taskItem.opis || "")}
                </p>

                {isAdmin && (
                  <button
                    onClick={() => deleteTask(taskItem.id)}
                    style={deleteButtonStyle}
                  >
                    {t.delete}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
        ) },
        ...materialModules.map((moduleItem) => ({
          key: "material-" + moduleItem.key,
          populated: getArbeitsMaterialsForGroup(moduleItem.groupName).length > 0,
          node: renderMaterialModule(moduleItem),
        })),
        { key: "tiles", populated: tiles.length > 0, node: (
<div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <h2 style={sectionTitleStyle}>🧱 {t.tiles}</h2>

          {isAdmin && (
            <button
              onClick={() => setShowTilesForm(!showTilesForm)}
              style={buttonStyle}
            >
              {showTilesForm ? t.close : t.addTiles}
            </button>
          )}
        </div>

        {showTilesForm && isAdmin && (
          <div style={formStyle}>
            <input
              value={tileName}
              onChange={(e) => setTileName(e.target.value)}
              placeholder={t.tileName}
              style={inputStyle}
            />

            <input
              value={tileStorage}
              onChange={(e) => setTileStorage(e.target.value)}
              placeholder={t.tileStorage}
              style={inputStyle}
            />

            <div style={rowStyle}>
              <input
                value={tileQuantity}
                onChange={(e) => setTileQuantity(e.target.value)}
                placeholder={t.quantity}
                style={inputStyle}
              />

              <select
                value={tileUnit}
                onChange={(e) => setTileUnit(e.target.value)}
                style={inputStyle}
              >
                <option value="Palette">Palette</option>
                <option value="Karton">Karton</option>
                <option value="Stück">Stück</option>
                <option value="m²">m²</option>
              </select>
            </div>

            <h3 style={smallTitleStyle}>{t.roomsForTile}</h3>

            {rooms.length === 0 ? (
              <p style={emptyStyle}>{t.noRooms}</p>
            ) : (
              <div style={checkBoxGridStyle}>
                {rooms.map((room) => (
                  <label key={room.id} style={checkBoxLabelStyle}>
                    <input
                      type="checkbox"
                      checked={selectedRooms.includes(String(room.id))}
                      onChange={() => toggleRoom(String(room.id))}
                    />
                    {room.naziv || room.name || "Raum"}
                  </label>
                ))}
              </div>
            )}

            <button onClick={addTiles} style={saveButtonStyle}>
              {t.saveTiles}
            </button>
          </div>
        )}

        {tiles.length === 0 ? (
          <p style={emptyStyle}>{t.noTiles}</p>
        ) : (
          <div style={listStyle}>
            {tiles.map((tile) => {
              const connectedRooms = getRoomsForTile(tile.id);

              return (
                <div key={tile.id} style={cardStyle}>
                  <h3 style={cardTitleStyle}>{tile.naziv}</h3>

                  {tile.lager && (
                    <p>
                      <strong>{t.storage}:</strong> {tile.lager}
                    </p>
                  )}

                  {(tile.kolicina || tile.jedinica) && (
                    <p>
                      <strong>{t.quantity}:</strong> {tile.kolicina}{" "}
                      {tile.jedinica}
                    </p>
                  )}

                  <div>
                    <strong>{t.rooms}:</strong>

                    {connectedRooms.length === 0 ? (
                      <p style={emptyStyle}>{t.notConnected}</p>
                    ) : (
                      <div style={roomListStyle}>
                        {connectedRooms.map((room) => (
                          <span key={room.id} style={roomBadgeStyle}>
                            {room.naziv || room.name || "Raum"}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {isAdmin && (
                    <button
                      onClick={() => deleteTiles(tile.id)}
                      style={deleteButtonStyle}
                    >
                      {t.delete}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
        ) },
        { key: "tools", populated: tools.length > 0, node: (
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <h2 style={sectionTitleStyle}>🛠 {t.tool}</h2>

          <div style={standardToolStyle}>
            ✓ {t.standardTool}
          </div>

          {isAdmin && (
            <button
              onClick={() => setShowToolsForm(!showToolsForm)}
              style={buttonStyle}
            >
              {showToolsForm ? t.close : t.addTools}
            </button>
          )}
        </div>

        {showToolsForm && isAdmin && (
          <div style={formStyle}>
            <div style={multiSelectStyle}>
              {toolList.map((tool) => {
                const checked = selectedTools.includes(tool);

                return (
                  <div key={tool} style={multiRowStyle}>
                    <label style={checkBoxLabelStyle}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTool(tool)}
                      />
                      {translateTool(tool)}
                    </label>

                    {checked && (
                      <input
                        value={toolQuantities[tool] || ""}
                        onChange={(e) =>
                          setToolQuantities({
                            ...toolQuantities,
                            [tool]: e.target.value,
                          })
                        }
                        placeholder={t.quantity}
                        style={smallInputStyle}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <button onClick={saveTools} style={saveButtonStyle}>
              {t.saveTools}
            </button>
          </div>
        )}

        {tools.length === 0 ? (
          <p style={emptyStyle}>{t.noTools}</p>
        ) : (
          <div style={listStyle}>
            {tools.map((tool) => (
              <div key={tool.id} style={cardStyle}>
                <h3 style={cardTitleStyle}>{translateTool(tool.naziv)}</h3>
                {tool.kolicina && (
                  <p>
                    <strong>{t.quantity}:</strong> {tool.kolicina}
                  </p>
                )}

                {isAdmin && (
                  <button
                    onClick={() => deleteTool(tool.id)}
                    style={deleteButtonStyle}
                  >
                    {t.delete}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
        ) },
        { key: "files", populated: files.length > 0, node: (
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <h2 style={sectionTitleStyle}>📎 {t.files}</h2>

          {isAdmin && (
            <button
              onClick={() => setShowFileForm(!showFileForm)}
              disabled={savingFiles}
              style={buttonStyle}
            >
              {showFileForm ? t.close : t.addFile}
            </button>
          )}
        </div>

        {showFileForm && isAdmin && (
          <div style={formStyle}>
            <input
              value={fileTitle}
              disabled={savingFiles}
              onChange={(e) => setFileTitle(e.target.value)}
              placeholder={t.fileTitle}
              style={inputStyle}
            />

            <label style={{...buttonStyle,display:"inline-block",maxWidth:"100%",boxSizing:"border-box",opacity:savingFiles?0.6:1}}>
              {fileUi.choose}
              <input
                type="file"
                accept="image/*,application/pdf,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.pdf"
                multiple
                disabled={savingFiles}
                onChange={(e) => { handleSelectedFiles(e.currentTarget.files); e.currentTarget.value = ""; }}
                style={{display:"none"}}
              />
            </label>

            {selectedFiles.length > 0 && (
              <div style={{margin:"12px 0",overflowWrap:"anywhere"}}>
                <strong>{fileUi.selected}: {selectedFiles.length}</strong>
                {selectedFiles.map((file,index) => <div key={index} style={{marginTop:6}}>{file.name}</div>)}
                {!savingFiles && <button onClick={() => {setSelectedFiles([]);setFileMessage("");}} style={{...buttonStyle,marginTop:10}}>{fileUi.clear}</button>}
              </div>
            )}
            <button onClick={saveFiles} disabled={savingFiles || !selectedFiles.length} style={{...saveButtonStyle,opacity:savingFiles || !selectedFiles.length ? 0.6 : 1}}>
              {savingFiles ? fileUi.saving : fileUi.save} ({selectedFiles.length})
            </button>
            {fileProgress && <p role="status">{fileProgress}</p>}
            {fileMessage && <p role="status" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{fileMessage}</p>}
          </div>
        )}

        {files.length === 0 ? (
          <p style={emptyStyle}>{t.noFiles}</p>
        ) : (
          <div style={listStyle}>
            {files.map((file) => (
              <div key={file.id} style={cardStyle}>
                <h3 style={cardTitleStyle}>{file.title || "Datei"}</h3>

                {isImageFile(file) ? (
                  <a href={file.file_url} target="_blank" style={fileLinkStyle}>
                    <img
                      src={file.file_url}
                      alt={file.title || "Bild"}
                      loading="lazy"
                      style={imageStyle}
                    />
                  </a>
                ) : (
                  <a
                    href={file.file_url}
                    target="_blank"
                    style={fileLinkStyle}
                  >
                    Datei öffnen
                  </a>
                )}

                {isAdmin && (
                  <button
                    onClick={() => deleteFile(file.id)}
                    style={deleteButtonStyle}
                  >
                    {t.delete}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
        ) },
        { key: "notes", populated: notes.length > 0, node: (
      <div style={sectionStyle}>
        <div style={sectionHeaderStyle}>
          <h2 style={sectionTitleStyle}>💡 {t.notes}</h2>

          {isAdmin && (
            <button
              onClick={() => setShowNoteForm(!showNoteForm)}
              style={buttonStyle}
            >
              {showNoteForm ? t.close : t.addNote}
            </button>
          )}
        </div>

        {showNoteForm && isAdmin && (
          <div style={formStyle}>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={t.noteText}
              style={textareaStyle}
            />

            <button onClick={saveNote} style={saveButtonStyle}>
              {t.saveNote}
            </button>
          </div>
        )}

        {notes.length === 0 ? (
          <p style={emptyStyle}>{t.noNotes}</p>
        ) : (
          <div style={listStyle}>
            {notes.map((note) => (
              <div key={note.id} style={cardStyle}>
                <p style={textBlockStyle}>{note.opis}</p>

                {isAdmin && (
                  <button
                    onClick={() => deleteNote(note.id)}
                    style={deleteButtonStyle}
                  >
                    {t.delete}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
        ) },
      ]
        .filter((section) => isAdmin || section.populated)
        .sort((a, b) => Number(b.populated) - Number(a.populated))
        .map((section) => <Fragment key={section.key}>{section.node}</Fragment>)}
    </main>
  );
}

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

const sectionStyle: any = {
  background: "#111",
  padding: "25px",
  borderRadius: "20px",
  marginBottom: "25px",
};

const sectionHeaderStyle: any = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: "15px",
  flexWrap: "wrap",
  marginBottom: "15px",
};

const sectionTitleStyle: any = {
  fontSize: "28px",
  fontWeight: "bold",
  marginBottom: "15px",
};

const emptyStyle: any = {
  color: "#9ca3af",
  marginTop: "10px",
};

const buttonStyle: any = {
  background: "#2563eb",
  color: "white",
  border: "none",
  borderRadius: "12px",
  padding: "14px 20px",
  fontSize: "16px",
  fontWeight: "bold",
  cursor: "pointer",
};

const saveButtonStyle: any = {
  background: "#16a34a",
  color: "white",
  border: "none",
  borderRadius: "12px",
  padding: "14px 20px",
  fontSize: "16px",
  fontWeight: "bold",
  cursor: "pointer",
  marginTop: "20px",
};

const deleteButtonStyle: any = {
  background: "#dc2626",
  color: "white",
  border: "none",
  borderRadius: "12px",
  padding: "12px 18px",
  fontSize: "15px",
  fontWeight: "bold",
  cursor: "pointer",
  marginTop: "18px",
};

const formStyle: any = {
  background: "#000",
  border: "1px solid #333",
  padding: "20px",
  borderRadius: "16px",
  marginBottom: "25px",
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

const smallInputStyle: any = {
  width: "180px",
  padding: "12px",
  borderRadius: "10px",
  border: "1px solid #333",
  background: "#1f2937",
  color: "white",
  fontSize: "15px",
};

const textareaStyle: any = {
  width: "100%",
  minHeight: "130px",
  padding: "14px",
  borderRadius: "12px",
  border: "1px solid #333",
  background: "#1f2937",
  color: "white",
  fontSize: "16px",
  marginBottom: "14px",
  resize: "vertical",
};

const rowStyle: any = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: "15px",
};

const smallTitleStyle: any = {
  fontSize: "18px",
  fontWeight: "bold",
  marginTop: "10px",
  marginBottom: "12px",
};

const quickCategoryWrapStyle: any = {
  display: "grid",
  gap: "16px",
  marginBottom: "18px",
};

const quickCategoryStyle: any = {
  background: "#111827",
  border: "1px solid #374151",
  borderRadius: "14px",
  padding: "14px",
};

const quickCategoryTitleStyle: any = {
  fontSize: "16px",
  fontWeight: "bold",
  marginBottom: "10px",
  color: "#93c5fd",
};

const quickButtonWrapStyle: any = {
  display: "flex",
  flexWrap: "wrap",
  gap: "10px",
};

const quickButtonStyle: any = {
  background: "#1f2937",
  color: "white",
  border: "1px solid #4b5563",
  borderRadius: "10px",
  padding: "10px 12px",
  fontSize: "14px",
  fontWeight: "bold",
  cursor: "pointer",
};

const multiSelectStyle: any = {
  display: "grid",
  gap: "12px",
};

const multiRowStyle: any = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  flexWrap: "wrap",
};

const checkBoxGridStyle: any = {
  display: "flex",
  flexWrap: "wrap",
  gap: "12px",
};

const checkBoxLabelStyle: any = {
  background: "#1f2937",
  padding: "12px 16px",
  borderRadius: "12px",
  display: "flex",
  gap: "8px",
  alignItems: "center",
  cursor: "pointer",
};

const listStyle: any = {
  display: "grid",
  gap: "18px",
};

const cardStyle: any = {
  background: "#000",
  border: "1px solid #333",
  borderRadius: "16px",
  padding: "20px",
};

const cardTitleStyle: any = {
  fontSize: "24px",
  fontWeight: "bold",
  marginBottom: "12px",
};

const textBlockStyle: any = {
  whiteSpace: "pre-wrap",
  lineHeight: "1.6",
  color: "#e5e7eb",
};

const roomListStyle: any = {
  display: "flex",
  flexWrap: "wrap",
  gap: "10px",
  marginTop: "10px",
};

const roomBadgeStyle: any = {
  background: "#1f2937",
  color: "white",
  padding: "8px 12px",
  borderRadius: "10px",
  fontSize: "14px",
  fontWeight: "bold",
};

const imageStyle: any = {
  width: "100%",
  maxWidth: "420px",
  borderRadius: "14px",
  marginTop: "10px",
};

const fileLinkStyle: any = {
  color: "#60a5fa",
  fontWeight: "bold",
  fontSize: "17px",
};

const standardToolStyle: any = {
  background: "#1f2937",
  padding: "14px",
  borderRadius: "12px",
  marginBottom: "20px",
  fontWeight: "bold",
  color: "#93c5fd",
};
