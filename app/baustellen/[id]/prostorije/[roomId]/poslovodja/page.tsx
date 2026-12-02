"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { selectFemaleVoice } from "../../../../../../lib/poslovodja/voice";
import { mapGroupedMaterials, mapExistingOfferWorkPlans, type ExistingMaterial, type ExistingOfferWorkPlan } from "../../../../../../lib/poslovodja/adapters";
import { matchOfferPosition, type CatalogItem, type OfferItem } from "../../../../../../lib/poslovodja/catalog";
import { extractCatalogMentions } from "../../../../../../lib/poslovodja/material-extraction";
import { parseMaterialVoiceAnswer } from "../../../../../../lib/poslovodja/material-voice-answer";
import { checkMaterialUnit } from "../../../../../../lib/poslovodja/material-unit-check";
import { nextDialogueQuestion } from "../../../../../../lib/poslovodja/dialogue";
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
type RecognitionResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type Recognition = { lang: string; onresult: ((event: RecognitionResult) => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void };
type RecognitionWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
const speechLang: Record<string, string> = { ba: "bs-BA", de: "de-AT", uz: "uz-UZ", en: "en-GB", cz: "cs-CZ" };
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
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const [context, setContext] = useState<{ site: string; room: string; materials: GroupedMaterial[]; positions: OfferItem[] } | null>(null);
  const [contextError, setContextError] = useState("");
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
  const recognition = useRef<Recognition | null>(null);
  const lastSpokenPrompt = useRef("");
  useEffect(() => {
    const saved = localStorage.getItem("lang") || "ba";
    setLang(labels[saved] ? saved : "ba");
    return () => recognition.current?.stop();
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
          setContext(null);
          setContextError(String(body.error || "Pristup podacima nije moguć."));
          return;
        }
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
  const nextQuestion = nextDialogueQuestion({ language: lang, kind: workKind, measurements, ceramicWork, movement });
  const index = stages.indexOf(stage);
  function listen() {
    // Avoid recording the spoken question as the worker’s answer.
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    const w = window as RecognitionWindow;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    if (listening) { recognition.current?.stop(); setListening(false); return; }
    const rec = new Ctor();
    rec.lang = speechLang[lang] || "bs-BA";
    rec.onresult = (event) => {
      const transcript = Array.from(event.results).map(r => r[0]?.transcript || "").join(" ");
      const spokenCommand = transcript.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").trim().replace(/[.!?]+$/, "");
      if (/^(ponovi|ponovite|wiederholen|wiederhole|repeat|zopakuj|takrorla)$/.test(spokenCommand)) {
        rec.stop();
        setListening(false);
        if (!speakText(voicePrompt)) setVoiceError(lang === "de" ? "Keine passende Frauenstimme gefunden." : "Nema dostupnog ženskog glasa.");
        return;
      }
      if (/^(dalje|nastavi|weiter|next|dalsi|keyingi)$/.test(spokenCommand)) {
        rec.stop();
        setListening(false);
        setStage(current => stages[Math.min(stages.indexOf(current) + 1, stages.length - 1)]);
        return;
      }
      if (/^(nazad|zuruck|zurueck|back|zpet|orqaga)$/.test(spokenCommand)) {
        rec.stop();
        setListening(false);
        setStage(current => stages[Math.max(stages.indexOf(current) - 1, 0)]);
        return;
      }
      if (/^(ispravi|ispravka|korrigieren|correct|edit|opravit|tuzat)$/.test(spokenCommand)) {
        rec.stop();
        setListening(false);
        setStage(current => current === "review" ? "productivity" : current);
        setMaterialAnswerMessage(lang === "de" ? "Was möchtest du korrigieren? Du kannst den Text bearbeiten." : "Što želiš ispraviti? Možeš urediti unos.");
        return;
      }
      setAnswers(previous => ({ ...previous, [stage]: [previous[stage], transcript].filter(Boolean).join(" ").trim() }));
      // On the material stage, recognize the answer to the current catalog question.
      // Never save a quantity without the worker's explicit review.
      if (stage === "material" && materialQuestions.length > 0) {
        const answer = parseMaterialVoiceAnswer(transcript);
        if (answer.kind === "skip") {
          setSkippedMaterialIds(previous => [...previous, String(materialQuestions[0].materialId)]);
          setMaterialQuantity("");
          setSpokenMaterialUnit(null);
          setMaterialAnswerMessage(lang === "de" ? "Nicht verwendet; nächster Vorschlag." : "Nije korišteno; sljedeći prijedlog.");
        } else if (answer.kind === "quantity") {
          setMaterialQuantity(String(answer.quantity));
          setSpokenMaterialUnit(answer.spokenUnit);
          setMaterialAnswerMessage(lang === "de" ? "Menge erkannt; bitte Material und Einheit prüfen und bestätigen." : "Količina prepoznata; provjeri materijal i jedinicu pa potvrdi.");
        } else {
          setMaterialAnswerMessage(lang === "de" ? "Antwort unklar; bitte Menge und Einheit angeben." : "Odgovor nije jasan; navedi količinu i jedinicu.");
        }
      }
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    recognition.current = rec;
    try { rec.start(); setListening(true); } catch { setListening(false); }
  }
  const texts = labels[lang] || labels.ba;
  const questions = prompts[lang] || prompts.ba;
  const t = ui[lang] || ui.ba;
  const voicePrompt = stage === "material" && materialQuestions.length > 0
    ? lang === "de" ? materialQuestions[0].promptDe : materialQuestions[0].promptBa
    : stage === "productivity" && nextQuestion ? nextQuestion.prompt : questions[index];
  const speakText = useCallback((message: string): boolean => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return false;
    const synthesizer = window.speechSynthesis;
    const voices = synthesizer.getVoices();
    // The device must provide an explicitly identifiable female voice.
    const preferred = selectFemaleVoice(voices, lang);
    const selected = voices.find(voice => voice.voiceURI === preferred?.voiceURI);
    if (!selected) return false;
    synthesizer.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = selected.lang;
    utterance.voice = selected;
    utterance.rate = 0.9;
    synthesizer.speak(utterance);
    return true;
  }, [lang]);
  useEffect(() => {
    if (!voiceOn || listening || !voicePrompt) return;
    const key = lang + ":" + stage + ":" + voicePrompt;
    if (lastSpokenPrompt.current === key) return;
    lastSpokenPrompt.current = key;
    if (!speakText(voicePrompt)) setVoiceError(lang === "de" ? "Keine passende Frauenstimme auf diesem Gerät gefunden." : "Na uređaju nije pronađen odgovarajući ženski glas.");
    else setVoiceError("");
  }, [voiceOn, listening, voicePrompt, lang, stage, speakText]);
  useEffect(() => () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  return (
    <main style={{ maxWidth: 660, margin: "0 auto", padding: 20, fontFamily: "Arial, sans-serif" }}>
      <Link href={`/baustellen/${siteId}/prostorije/${roomId}`}>← {t.back}</Link>
      <header style={{ textAlign: "center", margin: "24px 0" }}>
        <div aria-hidden="true" style={{ fontSize: 52 }}>👷</div>
        <h1 style={{ color: "#d97706", margin: 4 }}>Poslovođa</h1>
        <p style={{ color: "#777" }}>{t.test}</p>
      </header>
      {context && <section style={{ padding: 12, marginBottom: 16, border: "1px solid #ddd", borderRadius: 8 }}><strong>{context.site} · {context.room}</strong><p style={{ fontSize: 13 }}>{context.positions.length} {lang === "de" ? "Angebotspositionen" : "pozicija iz ponude"} · {context.materials.length} {lang === "de" ? "Katalogartikel" : "artikala u katalogu"}</p>{stage === "productivity" && answers.productivity.trim() && (() => { const m = matchOfferPosition(answers.productivity, context.positions); return <p style={{ fontSize: 13 }}>{m.status === "matched" ? `✓ ${m.item.titleDe}` : m.status === "ambiguous" ? `? ${m.candidates.map(x => x.titleDe).join(" / ")}` : "Nije pronađena pouzdana pozicija / Keine sichere Position gefunden"}</p>; })()}{stage === "material" && answers.material.trim() && (() => { const result = extractCatalogMentions(answers.material, context.materials); return <div style={{ fontSize: 13 }}><strong>{lang === "de" ? "Erkannte Materialien (unbestätigt)" : "Prepoznati materijali (nepotvrđeno)"}</strong>{result.mentions.map(m => <p key={String(m.item.id)}>✓ {m.item.name} — {m.quantity ?? "?"} {m.spokenUnit || m.item.unit || ""}</p>)}{result.ambiguous.length > 0 && <p>⚠ {lang === "de" ? "Mehrdeutige Artikel – bitte klären" : "Nejasni artikli – potrebno pojašnjenje"}</p>}{result.mentions.length === 0 && <p>{lang === "de" ? "Kein eindeutiger Katalogtreffer" : "Nema pouzdano prepoznatog artikla"}</p>}<small>{lang === "de" ? "Mengen und Einheiten müssen vor Speicherung bestätigt werden." : "Količine i jedinice moraju se provjeriti prije spremanja."}</small></div>; })()}</section>}
      {contextError && <p role="alert">{contextError}</p>}
      <nav aria-label="Koraci" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        {stages.map((s, i) => <button key={s} onClick={() => { recognition.current?.stop(); setListening(false); setStage(s); }} style={{ border: "1px solid #ccc", borderRadius: 16, padding: "8px 10px", background: s === stage ? "#fbbf24" : "#fff" }}>{i + 1}. {texts[i]}</button>)}
      </nav>
      {stage !== "review" ? <>
        <h2>{texts[index]}</h2>
        <p>{questions[index]}</p>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <button type="button" onClick={() => {
            if (voiceOn) {
              setVoiceOn(false);
              window.speechSynthesis?.cancel();
              lastSpokenPrompt.current = "";
            } else {
              if (!speakText(voicePrompt)) {
                setVoiceError(lang === "de" ? "Keine passende Frauenstimme auf diesem Gerät gefunden." : "Na uređaju nije pronađen odgovarajući ženski glas.");
                return;
              }
              setVoiceError("");
              lastSpokenPrompt.current = lang + ":" + stage + ":" + voicePrompt;
              setVoiceOn(true);
            }
          }} style={{ padding: "9px 14px", borderRadius: 8, border: "1px solid #d97706" }}>
            {voiceOn ? (lang === "de" ? "🔇 Stimme ausschalten" : "🔇 Isključi glas") : (lang === "de" ? "🔊 Stimme einschalten" : "🔊 Uključi glas")}
          </button>
          {voiceOn && <button type="button" onClick={() => { lastSpokenPrompt.current = lang + ":" + stage + ":" + voicePrompt; if (!speakText(voicePrompt)) setVoiceError(lang === "de" ? "Keine passende Frauenstimme auf diesem Gerät gefunden." : "Na uređaju nije pronađen odgovarajući ženski glas."); }} style={{ padding: "9px 14px", borderRadius: 8, border: "1px solid #ddd" }}>{lang === "de" ? "↻ Frage wiederholen" : "↻ Ponovi pitanje"}</button>}
        </div>
        {voiceError && <p role="alert">{voiceError}</p>}
        {nextQuestion && (stage === "productivity" || stage === "material") && <aside aria-live="polite" style={{ background: "#fff7ed", padding: 14, borderRadius: 10, marginBottom: 14 }}><strong>👷 {lang === "de" ? "Nächste Frage" : lang === "en" ? "Next question" : "Sljedeće pitanje"}</strong><p>{nextQuestion.prompt}</p>{nextQuestion.category !== stage && <button type="button" onClick={() => setStage(nextQuestion.category)}>{lang === "de" ? "Zur Frage" : "Idi na pitanje"}</button>}</aside>}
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
        <textarea aria-label={texts[index]} value={answers[stage]} onChange={e => setAnswers(a => ({ ...a, [stage]: e.target.value }))} rows={6} style={{ width: "100%", boxSizing: "border-box", padding: 12, fontSize: 18, borderRadius: 8 }} />
        <button type="button" onClick={listen} style={{ display: "block", marginTop: 12, padding: 14, width: "100%", borderRadius: 8, background: "#fbbf24", border: 0, fontSize: 18 }}>{listening ? `■ ${t.stop}` : `🎙 ${t.microphone}`}</button>
        <p style={{ color: "#666", fontSize: 13 }}>{t.unavailable}</p>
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
    </main>
  );
}
