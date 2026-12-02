"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "./page.module.css";
import { readAppLanguage, saveAppLanguage, normalizeAppLanguage } from "../../../../../lib/language";
import PoslovodjaRealtimeVoice, { type PoslovodjaVoiceHandle } from "./realtime-voice";
import { mapGroupedMaterials, mapExistingOfferWorkPlans, type ExistingMaterial, type ExistingOfferWorkPlan } from "../../../../../../lib/poslovodja/adapters";
import { matchOfferPosition, type CatalogItem, type OfferItem } from "../../../../../../lib/poslovodja/catalog";
import { extractCatalogMentions } from "../../../../../../lib/poslovodja/material-extraction";
import { parseMaterialVoiceAnswer } from "../../../../../../lib/poslovodja/material-voice-answer";
import { checkMaterialUnit } from "../../../../../../lib/poslovodja/material-unit-check";
import { suggestMaterialsForWork } from "../../../../../../lib/poslovodja/work-material";
import { materialQuestionsForWork, workMaterialGroupIds, WORK_MATERIAL_GROUPS, type GroupedMaterial } from "../../../../../../lib/poslovodja/material-groups";
import { ceramicMovementQuestions, reconcileCeramicStock, proposedAreaM2, productivityQuestions, type ProductivityKind, type ProductivityMeasurements, type CeramicMovement } from "../../../../../../lib/poslovodja/productivity-questions";

type Stage = "productivity" | "material" | "photos" | "hours" | "review";
const stages: Stage[] = ["productivity", "material", "photos", "hours", "review"];
const labels: Record<string, string[]> = {
  ba: ["Produktivnost", "Materijal", "Fotografije", "Radni sati", "Potvrda"],
  de: ["Produktivität", "Material", "Fotos", "Arbeitsstunden", "Bestätigung"],
  uz: ["Mahsuldorlik", "Material", "Rasmlar", "Ish soatlari", "Tasdiqlash"],
  en: ["Productivity", "Material", "Photos", "Work hours", "Review"],
  cz: ["Produktivita", "Materiál", "Fotografie", "Pracovní hodiny", "Potvrzení"],
};
const prompts: Record<string, string[]> = {
  ba: ["Šta si danas radio i koliko je trajalo?", "Koji materijal si uzeo i koliko potrošio?", "Imaš li fotografije obavljenog rada?", "Kada si počeo, završio i imao pauzu?", "Provjeri sve što si rekao prije potvrde."],
  de: ["Was hast du heute gemacht und wie lange?", "Welches Material hast du geholt und verbraucht?", "Hast du Fotos von deiner Arbeit?", "Wann hast du begonnen, aufgehört und Pause gemacht?", "Prüfe deine Angaben vor der Bestätigung."],
  uz: ["Bugun nima ish qildingiz va qancha vaqt ketdi?", "Qaysi materialni oldingiz va qancha ishlatdingiz?", "Ishingizning fotosuratlari bormi?", "Qachon boshladingiz, tugatdingiz va tanaffus qildingiz?", "Tasdiqlashdan oldin ma'lumotlarni tekshiring."],
  en: ["What did you do today and how long did it take?", "What material did you take and use?", "Do you have photos of the work?", "When did you start, finish and take breaks?", "Review your answers before confirming."],
  cz: ["Co jsi dnes dělal a jak dlouho?", "Jaký materiál jsi vzal a spotřeboval?", "Máš fotografie práce?", "Kdy jsi začal, skončil a měl přestávku?", "Před potvrzením zkontroluj odpovědi."],
};
const ui: Record<string, { back: string; test: string; microphone: string; stop: string; next: string; edit: string; unavailable: string; preview: string; confirm: string }> = {
  ba: { back: "Nazad", test: "Testna verzija – ništa se ne sprema", microphone: "Mikrofon", stop: "Zaustavi", next: "Dalje", edit: "Ispravi", unavailable: "Ako mikrofon nije podržan, upiši odgovor.", preview: "Ovo je probni prikaz. Službeni njemački zapis i spremanje još nisu omogućeni.", confirm: "Potvrda još nije dostupna" },
  de: { back: "Zurück", test: "Testversion – nichts wird gespeichert", microphone: "Mikrofon", stop: "Stoppen", next: "Weiter", edit: "Bearbeiten", unavailable: "Falls das Mikrofon nicht unterstützt wird, Antwort eintippen.", preview: "Nur Vorschau. Deutscher amtlicher Eintrag und Speicherung sind noch nicht verfügbar.", confirm: "Bestätigung noch nicht verfügbar" },
  uz: { back: "Orqaga", test: "Sinov versiyasi – ma’lumot saqlanmaydi", microphone: "Mikrofon", stop: "To‘xtatish", next: "Keyingi", edit: "Tuzatish", unavailable: "Mikrofon ishlamasa, javobni yozing.", preview: "Bu sinov ko‘rinishi. Rasmiy nemischa yozuv va saqlash hali mavjud emas.", confirm: "Tasdiqlash hozircha mavjud emas" },
  en: { back: "Back", test: "Test version – nothing is saved", microphone: "Microphone", stop: "Stop", next: "Next", edit: "Edit", unavailable: "If the microphone is unavailable, type your answer.", preview: "Preview only. The official German record and saving are not yet available.", confirm: "Confirmation not yet available" },
  cz: { back: "Zpět", test: "Testovací verze – nic se neukládá", microphone: "Mikrofon", stop: "Zastavit", next: "Další", edit: "Upravit", unavailable: "Pokud mikrofon nefunguje, napište odpověď.", preview: "Pouze náhled. Oficiální německý záznam a ukládání zatím nejsou dostupné.", confirm: "Potvrzení zatím není dostupné" },
};
export default function PoslovodjaPage() {
  const params = useParams();
  const siteId = String(params.id);
  const roomId = String(params.roomId);
  const [lang, setLang] = useState("ba");
  const [stage, setStage] = useState<Stage>("productivity");
  const [answers, setAnswers] = useState<Record<Stage, string>>({ productivity: "", material: "", photos: "", hours: "", review: "" });
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const [context, setContext] = useState<{ site: string; room: string; materials: GroupedMaterial[]; positions: OfferItem[] } | null>(null);
  const [contextError, setContextError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [workKind, setWorkKind] = useState<ProductivityKind>("floor");
  const [ceramicWork, setCeramicWork] = useState(false);
  const [measurements, setMeasurements] = useState<ProductivityMeasurements>({});
  const [movement, setMovement] = useState<CeramicMovement>({});
  const [openingStock, setOpeningStock] = useState<string>("");
  const [skippedMaterialIds, setSkippedMaterialIds] = useState<string[]>([]);
  const [materialQuantity, setMaterialQuantity] = useState("");
  const [spokenMaterialUnit, setSpokenMaterialUnit] = useState<string | null>(null);
  const [materialAnswerMessage, setMaterialAnswerMessage] = useState("");
  const [reviewedMaterials, setReviewedMaterials] = useState<Array<{ id: string; name: string; quantity: number; unit: string }>>([]);
  const [projectM2, setProjectM2] = useState(false);
  const [billingMode, setBillingMode] = useState<"unknown" | "m2" | "position">("unknown");
  const [billingStatus, setBillingStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [areaApproved, setAreaApproved] = useState(false);
  const voiceRef = useRef<PoslovodjaVoiceHandle | null>(null);
  const reviewDetailsRef = useRef<HTMLDetailsElement | null>(null);
  useEffect(() => {
    // Same language setting as the main app and login, not a separate Poslovodja default.
    setLang(readAppLanguage("de"));
  }, []);
  useEffect(() => {
    let cancelled = false;
    async function loadContext() {
      if (!/^[1-9]\d*$/.test(siteId) || !/^[1-9]\d*$/.test(roomId)) {
        setContextError("Neispravno gradilište ili prostorija.");
        return;
      }
      try {
        const url = "/api/poslovodja/context?siteId=" + encodeURIComponent(siteId) + "&roomId=" + encodeURIComponent(roomId);
        const response = await fetch(url, { cache: "no-store", credentials: "same-origin" });
        const body = await response.json();
        if (cancelled) return;
        if (!response.ok) {
          setNeedsLogin(response.status === 401);
          setContext(null);
          setContextError(String(body.error || "Pristup podacima nije moguć."));
          return;
        }
        setNeedsLogin(false);
        setContext({
          site: String(body.site),
          room: String(body.room),
          materials: mapGroupedMaterials(body.materials as ExistingMaterial[]),
          positions: mapExistingOfferWorkPlans(body.offers as ExistingOfferWorkPlan[]),
        });
        setContextError("");
      } catch {
        if (!cancelled) {
          setContext(null);
          setContextError("Kontext konnte nicht geladen werden / Podaci nisu dostupni.");
        }
      }
    }
    void loadContext();
    return () => { cancelled = true; };
  }, [siteId, roomId]);
  const calculatedArea = workKind === "floor" || workKind === "wall" ? proposedAreaM2(workKind, measurements) : null;
  useEffect(() => {
    let cancelled = false;
    async function loadBilling() {
      try {
        const response = await fetch(`/api/poslovodja/billing?siteId=${encodeURIComponent(siteId)}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Billing setting unavailable");
        const data = await response.json();
        if (cancelled) return;
        const mode = data.ready === true && data.configuredByAdmin === true && (data.mode === "m2" || data.mode === "position") ? data.mode : "unknown";
        setBillingMode(mode);
        setProjectM2(mode === "m2");
        setBillingStatus(data.ready === true ? "ready" : "unavailable");
      } catch {
        if (!cancelled) { setProjectM2(false); setBillingMode("unknown"); setBillingStatus("unavailable"); }
      }
    }
    void loadBilling();
    return () => { cancelled = true; };
  }, [siteId]);
  const workDescription = [answers.productivity, measurements.workName || ""].join(" ");
  const workMaterialHint = suggestMaterialsForWork(workDescription, context?.materials || []);
  const relevantGroupIds = workMaterialGroupIds(workDescription);
  const materialQuestions = materialQuestionsForWork(workDescription, context?.materials || [], [], [...skippedMaterialIds, ...reviewedMaterials.map(item => item.id)]);
  const unitCheck = materialQuestions.length > 0 && spokenMaterialUnit ? checkMaterialUnit(spokenMaterialUnit, materialQuestions[0].unit) : null;
  const index = stages.indexOf(stage);
  const texts = labels[lang] || labels.ba;
  const questions = prompts[lang] || prompts.ba;
  const t = ui[lang] || ui.ba;
  // Voice conversations are open-ended; do not show the manual form's next
  // required field as a new question while the worker is still describing work.
  const firstQuestion: Record<string, string> = {
    ba: "Ispričaj mi svojim riječima šta si danas radio. Slušam.",
    de: "Erzähl mir einfach, was du heute gearbeitet hast. Ich höre zu.",
    uz: "Bugun nima ish qilganingizni aytib bering. Men tinglayapman.",
    cz: "Povězte mi, co jste dnes dělal. Poslouchám.",
    en: "Tell me what you worked on today. I'm listening.",
  };
  const listeningPrompt: Record<string, string> = {
    ba: "Slobodno nastavi. Pitat ću samo ako nešto važno nedostaje.",
    de: "Erzähl gern weiter. Ich frage nur, wenn eine wichtige Angabe fehlt.",
    uz: "Davom etavering. Faqat muhim maʼlumot yetishmasa so‘rayman.",
    cz: "Pokračujte. Zeptám se jen tehdy, když bude chybět důležitý údaj.",
    en: "Please continue. I'll only ask if something important is missing.",
  };
  const voicePrompt = answers[stage].trim()
    ? listeningPrompt[lang] || listeningPrompt.ba
    : stage === "productivity" ? firstQuestion[lang] || firstQuestion.ba : questions[index];
  return (
    <main className={styles.shell}>
      <header className={styles.top}>
        <Link href={"/baustellen/" + siteId + "/prostorije/" + roomId}>← {t.back}</Link>
        <div className={styles.brand}>
          <button type="button" className={styles.avatarTalk} aria-label={lang === "de" ? "Auf den Polier tippen und sprechen" : "Klikni na poslovođu za razgovor"} title={lang === "de" ? "Tippen zum Sprechen" : "Klikni za razgovor"} onClick={() => voiceRef.current?.toggle()} disabled={needsLogin}>👷‍♂️</button>
          <div><strong>Poslovođa</strong><small>{t.test}</small></div>
        </div>
        <select className={styles.lang} aria-label="Sprache / Jezik" value={lang} onChange={(event) => {
          const value = normalizeAppLanguage(event.target.value);
          setLang(value); saveAppLanguage(value);
        }}>
          <option value="de">DE</option><option value="ba">BA/HR</option><option value="uz">UZ</option><option value="cz">CZ</option><option value="en">EN</option>
        </select>
      </header>
      {needsLogin && <div role="alert" className={styles.loginWarning}>
        <strong>{lang === "de" ? "Bitte auf dieser Testadresse anmelden." : "Prijavi se na ovoj testnoj adresi."}</strong>
        <p>{lang === "de" ? "Jede Vercel-Testadresse hat eine eigene Anmeldung. Nach dem Login kommst du direkt hierher zurück." : "Svaka Vercel testna adresa ima svoju prijavu. Nakon prijave vratit ćeš se direktno u ovu sobu."}</p>
        <Link href={"/login?next=" + encodeURIComponent("/baustellen/" + siteId + "/prostorije/" + roomId + "/poslovodja")}>
          {lang === "de" ? "Anmelden und Sprachgespräch starten →" : "Prijavi se i pokreni AI razgovor →"}
        </Link>
      </div>}
      <section className={styles.voicePanel} aria-label={lang === "de" ? "Sprachassistent" : "Glasovni asistent"}>
        <p className={styles.contextLine}>
          {context ? context.site + " · " + context.room : lang === "de" ? "Baustellenkontext wird geladen" : "Učitavanje gradilišta"}
          {" · " + texts[index]}
        </p>
        <p className={styles.question} aria-live="polite">{voicePrompt}</p>
        {!needsLogin && <PoslovodjaRealtimeVoice
          ref={voiceRef}
          siteId={siteId} roomId={roomId} language={lang} stage={stage}
          onWorkerTranscript={(transcript) => {
            setAnswers(previous => ({
              ...previous,
              [stage]: [previous[stage], transcript].filter(Boolean).join(" ").trim(),
            }));
          }}
        />}
        {contextError && <p className={styles.warning} role="alert">{contextError}</p>}
        <textarea aria-label={texts[index]} value={answers[stage]} onChange={(event) => setAnswers(old => ({ ...old, [stage]: event.target.value }))} rows={2}
          placeholder={lang === "de" ? "Antwort hier schreiben…" : "Odgovor možeš napisati ovdje…"} />
      </section>
      <div className={styles.sectionPicker}>
        <label htmlFor="poslovodja-section">{lang === "de" ? "Was möchtest du eintragen?" : lang === "en" ? "What would you like to record?" : lang === "uz" ? "Nimani kiritmoqchisiz?" : lang === "cz" ? "Co chcete zapsat?" : "Što želiš unijeti?"}</label>
        <select id="poslovodja-section" value={stage} onChange={(event) => setStage(event.target.value as Stage)}>
          {stages.map((s, i) => <option key={s} value={s}>{texts[i]}</option>)}
        </select>
      </div>
      <section className={styles.spokenReview} aria-label={lang === "de" ? "Gesprächsnotizen" : "Bilješke iz razgovora"}>
        <strong>{lang === "de" ? "Was aus dem Gespräch erfasst wurde" : lang === "uz" ? "Suhbatdan yozib olingan maʼlumotlar" : lang === "cz" ? "Co bylo zaznamenáno z rozhovoru" : lang === "en" ? "What was captured from the conversation" : "Šta je zabilježeno iz razgovora"}</strong>
        {stages.slice(0, 4).some(s => answers[s].trim()) ? (
          stages.slice(0, 4).filter(s => answers[s].trim()).map(s => (
            <div key={s} className={styles.spokenEntry}>
              <strong>{texts[stages.indexOf(s)]}</strong>
              <p>{answers[s]}</p>
            </div>
          ))
        ) : <p>{lang === "de" ? "Noch keine Spracheingabe erfasst." : lang === "en" ? "No speech has been captured yet." : lang === "uz" ? "Hali nutq yozib olinmagan." : lang === "cz" ? "Zatím nebyla zaznamenána žádná řeč." : "Još nema zabilježenog govora."}</p>}
        <button type="button" onClick={() => {
          setStage("review");
          if (reviewDetailsRef.current) {
            reviewDetailsRef.current.open = true;
            reviewDetailsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }}>{lang === "de" ? "Eintrag prüfen und korrigieren" : lang === "uz" ? "Yozuvni tekshirish va tuzatish" : lang === "cz" ? "Zkontrolovat a opravit záznam" : lang === "en" ? "Review and correct entry" : "Pregledaj i ispravi zapis"}</button>
        <p className={styles.previewNotice}>{t.test} — {lang === "de" ? "Die Notizen sind kein gespeicherter Arbeitsnachweis." : lang === "en" ? "These notes are not saved work records." : lang === "uz" ? "Bu eslatmalar saqlangan ish yozuvi emas." : lang === "cz" ? "Tyto poznámky nejsou uloženým pracovním záznamem." : "Ovo su bilješke za provjeru, nisu spremljeni radni unosi."}</p>
      </section>
      <details ref={reviewDetailsRef} className={styles.details}>
        <summary>{lang === "de" ? "Details und manuelle Eingabe öffnen" : "Otvori detalje i ručni unos"}</summary>
        {context && <p className={styles.status}>
          {context.positions.length} {lang === "de" ? "Angebotspositionen" : "pozicija iz ponude"}
          {" · "}{context.materials.length} {lang === "de" ? "Katalogartikel" : "artikala iz kataloga"}
        </p>}
      {stage !== "review" ? <>
        <h2>{texts[index]}</h2>
        <p>{questions[index]}</p>
        {stage === "productivity" && <section style={{ padding: 14, marginBottom: 14, border: "1px solid #ddd", borderRadius: 10 }}><label>{lang === "de" ? "Art der Arbeit" : "Vrsta posla"} <select value={workKind} onChange={e => setWorkKind(e.target.value as ProductivityKind)}><option value="floor">Pod / Boden m²</option><option value="wall">Zid / Wand m²</option><option value="linear">Dužni metri / Laufmeter</option><option value="free">Slobodni unos / Freie Eingabe</option></select></label><p style={{ fontSize: 13, color: "#92400e" }}>{lang === "de" ? `Abrechnungsart: ${projectM2 ? "m²" : billingMode === "position" ? "Angebotspositionen" : billingStatus === "ready" ? "nicht festgelegt" : "nicht verfügbar"}` : `Način obračuna: ${projectM2 ? "m²" : billingMode === "position" ? "prema pozicijama iz ponude" : billingStatus === "ready" ? "nije određen" : "postavka nije dostupna"}` }</p><p><label><input type="checkbox" checked={ceramicWork} onChange={e => setCeramicWork(e.target.checked)} /> {lang === "de" ? "Keramik / Fliesen" : "Keramika / pločice"}</label></p>{productivityQuestions(workKind, measurements, ceramicWork, projectM2).map(key => <label key={key} style={{ display: "block", marginTop: 10 }}>{({wall_orientation:"Koji zid gledano od vrata? / Welche Wand vom Eingang?",work_name:"Naziv posla / Arbeitsbezeichnung",unit:"Jedinica / Einheit",floor_length:"Dužina poda (m) / Bodenlänge",floor_width:"Širina poda (m) / Bodenbreite",wall_length:"Dužina zida (m) / Wandlänge",wall_height:"Visina zida (m) / Wandhöhe",area:"Površina (m²) / Fläche",linear_metres:"Dužni metri / Laufmeter",duration:"Trajanje (min) / Dauer",ceramic_name:"Naziv keramike (upiši Ne znam ako nije poznat) / Fliesenname",ceramic_format:"Format keramike (npr. 60x120) / Fliesenformat"} as Record<string,string>)[key]}<input style={{ display: "block", width: "100%", padding: 9, boxSizing: "border-box" }} type={["floor_length","floor_width","wall_length","wall_height","area","linear_metres","duration"].includes(key) ? "number" : "text"} min="0" step="any" value={key === "floor_length" || key === "wall_length" ? measurements.lengthM ?? "" : key === "floor_width" ? measurements.widthM ?? "" : key === "wall_height" ? measurements.heightM ?? "" : key === "area" ? measurements.areaM2 ?? "" : key === "linear_metres" ? measurements.linearM ?? "" : key === "duration" ? measurements.durationMinutes ?? "" : key === "wall_orientation" ? measurements.wallOrientation ?? "" : key === "ceramic_name" ? measurements.ceramicName ?? "" : key === "ceramic_format" ? measurements.ceramicFormat ?? "" : key === "work_name" ? measurements.workName ?? "" : key === "unit" ? measurements.unit ?? "" : ""} onChange={e => { setAreaApproved(false); const field = ({floor_length:"lengthM",wall_length:"lengthM",floor_width:"widthM",wall_height:"heightM",area:"areaM2",linear_metres:"linearM",duration:"durationMinutes",wall_orientation:"wallOrientation",ceramic_name:"ceramicName",ceramic_format:"ceramicFormat",work_name:"workName",unit:"unit"} as Record<string, keyof ProductivityMeasurements>)[key]; if(field) setMeasurements(old => ({...old,[field]:["ceramicName","ceramicFormat","workName","unit","wallOrientation"].includes(field) ? e.target.value : e.target.value === "" ? null : Number(e.target.value)})); }} /></label>)}</section>}
        {stage === "material" && relevantGroupIds.length > 0 && <aside style={{ background: "#f8fafc", padding: 14, borderRadius: 10, marginBottom: 14 }}><strong>{lang === "de" ? "Materialgruppen zur Arbeit" : "Grupe materijala za ovaj posao"}</strong><p>{WORK_MATERIAL_GROUPS.filter(group => relevantGroupIds.includes(group.groupId)).map(group => group.label).join(", ")}</p>{materialQuestions.length > 0 && <><p>{lang === "de" ? materialQuestions[0].promptDe : materialQuestions[0].promptBa}</p><button type="button" onClick={() => {
  const answer = parseMaterialVoiceAnswer(answers.material);
  if (answer.kind === "skip") {
    setSkippedMaterialIds(old => [...old, String(materialQuestions[0].materialId)]);
    setMaterialQuantity("");
    setSpokenMaterialUnit(null);
    setAnswers(old => ({ ...old, material: "" }));
    setMaterialAnswerMessage(lang === "de" ? "Nicht verwendet; nächster Vorschlag." : "Nije korišteno; sljedeći prijedlog.");
  } else if (answer.kind === "quantity") {
    setMaterialQuantity(String(answer.quantity));
    setSpokenMaterialUnit(answer.spokenUnit);
    setMaterialAnswerMessage(lang === "de" ? "Menge erkannt. Einheit und Material prüfen und unten übernehmen." : "Količina prepoznata. Provjeri jedinicu i materijal pa potvrdi ispod.");
  } else {
    setMaterialAnswerMessage(lang === "de" ? "Antwort unklar. Bitte Menge und Einheit angeben." : "Odgovor nije jasan. Navedi količinu i jedinicu.");
  }
}}>{lang === "de" ? "Gesprochene Antwort auswerten" : "Obradi izgovoreni odgovor"}</button>{materialAnswerMessage && <p role="status">{materialAnswerMessage}</p>}{unitCheck === "mismatch" && <p role="alert" style={{ color: "#b45309" }}>{lang === "de" ? `Gesprochen: ${spokenMaterialUnit}; Katalog: ${materialQuestions[0].unit}. Bitte Einheit klären.` : `Izgovoreno: ${spokenMaterialUnit}; katalog: ${materialQuestions[0].unit}. Provjeri jedinicu.`}</p>}<label style={{ display: "block", marginBottom: 8 }}>{lang === "de" ? "Verbrauchte Menge" : "Potrošena količina"} <input type="number" min="0" step="any" value={materialQuantity} onChange={event => setMaterialQuantity(event.target.value)} style={{ width: 110, padding: 8 }} /> {materialQuestions[0].unit || ""}</label><button type="button" disabled={unitCheck === "mismatch" || !materialQuantity.trim() || !Number.isFinite(Number(materialQuantity)) || Number(materialQuantity) <= 0} onClick={() => { const item = materialQuestions[0]; setReviewedMaterials(old => [...old, { id: String(item.materialId), name: item.materialName, quantity: Number(materialQuantity), unit: item.unit || "" }]); setMaterialQuantity(""); setSpokenMaterialUnit(null); setAnswers(old => ({ ...old, material: "" })); }}>{lang === "de" ? "Zur Prüfung übernehmen (nicht speichern)" : "Dodaj za provjeru (bez spremanja)"}</button> <button type="button" onClick={() => { setMaterialQuantity(""); setSkippedMaterialIds(old => [...old, String(materialQuestions[0].materialId)]); }}>{lang === "de" ? "Nicht verwendet – nächstes Material" : "Nisam koristio – sljedeći materijal"}</button></>}{reviewedMaterials.length > 0 && <div style={{ marginTop: 12 }}><strong>{lang === "de" ? "Zur Prüfung vorgemerkt" : "Za provjeru (nije spremljeno)"}</strong>{reviewedMaterials.map(item => <p key={item.id}>{item.name}: {item.quantity} {item.unit} <button type="button" onClick={() => setReviewedMaterials(old => old.filter(x => x.id !== item.id))}>{lang === "de" ? "Entfernen" : "Ukloni"}</button></p>)}</div>}<small style={{ display: "block", marginTop: 8 }}>{lang === "de" ? "Nur Vorschläge. Eine Menge wird erst nach Bestätigung gespeichert. Häufigkeit noch nicht verbunden." : "Samo prijedlozi. Količina se upisuje tek nakon potvrde. Učestalost još nije povezana."}</small></aside>}
        {stage === "material" && workMaterialHint && <aside style={{ background: "#fff7ed", padding: 14, borderRadius: 10, marginBottom: 14 }}><strong>{lang === "de" ? "Material zur ausgeführten Arbeit" : "Materijal povezan s poslom"}</strong><p>{lang === "de" ? workMaterialHint.promptDe : workMaterialHint.promptBa}</p>{workMaterialHint.catalogSuggestions.length > 0 && <p style={{ fontSize: 13 }}>{lang === "de" ? "Mögliche Katalogartikel (nicht bestätigt): " : "Mogući artikli iz kataloga (nepotvrđeno): "}{workMaterialHint.catalogSuggestions.map(x => x.name).join(", ")}</p>}<small>{lang === "de" ? "Freiwillige Angabe; keine Menge wird automatisch gespeichert." : "Odgovor nije obavezan. Potrošnja se ne upisuje automatski."}</small></aside>}
        {stage === "material" && ceramicWork && <details style={{ marginBottom: 14 }}><summary>{lang === "de" ? "Kartons erfassen (nur bei Änderung)" : "Unos kartona (samo ako je bilo promjene)"}</summary><section style={{ padding: 14, marginBottom: 14, border: "1px solid #ddd", borderRadius: 10 }}><strong>{lang === "de" ? "Keramikbewegung (Kartons)" : "Kretanje keramike (kartoni)"}</strong>{(["takenCartons","consumedCartons","reservedOnSiteCartons","returnedToCompanyCartons"] as const).map(key => <label key={key} style={{ display: "block", marginTop: 10 }}>{({takenCartons:"Preuzeto / Übernommen",consumedCartons:"Potrošeno / Verbraucht",reservedOnSiteCartons:"Ostavljeno na gradilištu / Auf Baustelle",returnedToCompanyCartons:"Vraćeno u firmu / Zurückgegeben"} as const)[key]}<input type="number" min="0" step="any" value={movement[key] ?? ""} onChange={e => setMovement(old => ({...old,[key]:e.target.value === "" ? null : Number(e.target.value)}))} style={{ display: "block", width: "100%", padding: 9, boxSizing: "border-box" }} /></label>)}<label style={{ display: "block", marginTop: 10 }}>Početno stanje kartona / Anfangsbestand (ako je poznato)<input type="number" min="0" step="any" value={openingStock} onChange={e => setOpeningStock(e.target.value)} style={{ display: "block", width: "100%", padding: 9, boxSizing: "border-box" }} /></label>{reconcileCeramicStock(movement, openingStock.trim() === "" ? null : Number(openingStock)).status === "opening_unknown" && <p>⚠ {lang === "de" ? "Anfangsbestand unbekannt; Bestandsabgleich nicht möglich." : "Početno stanje nije poznato; nije moguće potvrditi stanje zaliha."}</p>}{reconcileCeramicStock(movement, openingStock.trim() === "" ? null : Number(openingStock)).status === "difference" && <p role="alert">⚠ {lang === "de" ? "Bestandsdifferenz" : "Razlika u zalihama"}: {reconcileCeramicStock(movement, Number(openingStock)).difference}</p>}{ceramicMovementQuestions(movement).length > 0 && <p style={{ fontSize: 13 }}>⚠ {lang === "de" ? "Angaben fehlen" : "Nedostaju podaci"}</p>}</section></details>}
        {stage === "productivity" && calculatedArea !== null && <section style={{ padding: 12, marginBottom: 12, border: "1px solid #d97706", borderRadius: 8 }}><p>{lang === "de" ? "Berechnete Fläche" : "Izračunata površina"}: <strong>{calculatedArea} m²</strong></p><label><input type="checkbox" checked={areaApproved} onChange={e => setAreaApproved(e.target.checked)} /> {lang === "de" ? "Ich bestätige diese Fläche" : "Potvrđujem ovu površinu"}</label></section>}
        {stage === "photos" && <div style={{ marginTop: 16 }}><input aria-label={texts[2]} type="file" accept="image/*" multiple onChange={e => setPhotoNames(Array.from(e.target.files || []).map(f => f.name))} /><p>{photoNames.join(", ")}</p><small>{lang === "de" ? "Dateien werden noch nicht hochgeladen." : lang === "en" ? "Files are not uploaded in this preview." : lang === "cz" ? "Soubory se v náhledu nenahrávají." : lang === "uz" ? "Bu sinovda fayllar yuklanmaydi." : "Fotografije se u ovoj probnoj verziji ne učitavaju na server."}</small></div>}
      </> : <>
        <h2>{questions[4]}</h2>
        {stages.slice(0, 4).map((s, i) => <section key={s} style={{ padding: 12, marginBottom: 10, border: "1px solid #ddd", borderRadius: 8 }}><strong>{texts[i]}</strong><p style={{ whiteSpace: "pre-wrap" }}>{answers[s] || "—"}</p><button onClick={() => setStage(s)}>✎ {t.edit}</button></section>)}
        <section style={{ padding: 12, marginBottom: 10, border: "1px solid #ddd", borderRadius: 8 }}><strong>{lang === "de" ? "Leistung: Messwerte" : "Produktivnost: mjere"}</strong><p>{workKind} · {JSON.stringify(measurements)}</p>{calculatedArea !== null && <p>{calculatedArea} m² · {areaApproved ? "✓ potvrđeno / bestätigt" : "⚠ nepotvrđeno / unbestätigt"}</p>}{ceramicWork && <><strong>{lang === "de" ? "Keramik: Kartons" : "Keramika: kartoni"}</strong><p>{JSON.stringify(movement)}</p></>}</section><p style={{ color: "#b45309" }}>{t.preview}</p>
        <button disabled style={{ padding: 14, width: "100%" }}>{t.confirm}</button>
      </>}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <button disabled={index === 0} onClick={() => setStage(stages[index - 1])}>←</button>
        <button disabled={index === 4} onClick={() => setStage(stages[index + 1])}>{index === 3 ? texts[4] : t.next} →</button>
      </div>
      </details>
    </main>
  );
}
