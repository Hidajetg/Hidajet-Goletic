"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../../../../../lib/supabase";
import { mapExistingMaterials, mapExistingOfferWorkPlans, type ExistingMaterial, type ExistingOfferWorkPlan } from "../../../../../lib/poslovodja/adapters";
import { matchOfferPosition, type CatalogItem, type OfferItem } from "../../../../../lib/poslovodja/catalog";
import { extractCatalogMentions } from "../../../../../lib/poslovodja/material-extraction";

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
  const [photoNames, setPhotoNames] = useState<string[]>([]);
  const [context, setContext] = useState<{ site: string; room: string; materials: CatalogItem[]; positions: OfferItem[] } | null>(null);
  const [contextError, setContextError] = useState("");
  const recognition = useRef<Recognition | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("lang") || "ba";
    setLang(labels[saved] ? saved : "ba");
    return () => recognition.current?.stop();
  }, []);
  useEffect(() => {
    let cancelled = false;
    async function loadContext() {
      if (!/^\\d+$/.test(siteId) || !/^\\d+$/.test(roomId)) return;
      const [site, room, materials, offers] = await Promise.all([
        supabase.from("baustellen").select("id,naziv").eq("id", siteId).maybeSingle(),
        supabase.from("prostorije").select("id,baustelle_id,naziv").eq("id", roomId).eq("baustelle_id", siteId).maybeSingle(),
        supabase.from("materials").select("id,naziv,jedinica,naziv_de,naziv_ba,naziv_en,naziv_uz,active").eq("active", true),
        supabase.from("ai_offer_work_plans").select("id,baustelle_id,room_id,description_de,translated_names,unit,is_pauschal").eq("baustelle_id", siteId),
      ]);
      if (cancelled) return;
      if (site.error || room.error || materials.error || offers.error || !site.data || !room.data) {
        setContextError("Kontext konnte nicht geladen werden / Podaci nisu dostupni.");
        return;
      }
      const relevant = (offers.data as ExistingOfferWorkPlan[]).filter(x => x.room_id === null || String(x.room_id) === roomId);
      setContext({ site: site.data.naziv, room: room.data.naziv, materials: mapExistingMaterials(materials.data as ExistingMaterial[]), positions: mapExistingOfferWorkPlans(relevant) });
    }
    void loadContext();
    return () => { cancelled = true; };
  }, [siteId, roomId]);
  const index = stages.indexOf(stage);
  function listen() {
    const w = window as RecognitionWindow;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    if (listening) { recognition.current?.stop(); setListening(false); return; }
    const rec = new Ctor();
    rec.lang = speechLang[lang] || "bs-BA";
    rec.onresult = (event) => {
      const transcript = Array.from(event.results).map(r => r[0]?.transcript || "").join(" ");
      setAnswers(previous => ({ ...previous, [stage]: [previous[stage], transcript].filter(Boolean).join(" ").trim() }));
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    recognition.current = rec;
    try { rec.start(); setListening(true); } catch { setListening(false); }
  }
  const texts = labels[lang] || labels.ba;
  const questions = prompts[lang] || prompts.ba;
  const t = ui[lang] || ui.ba;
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
        <textarea aria-label={texts[index]} value={answers[stage]} onChange={e => setAnswers(a => ({ ...a, [stage]: e.target.value }))} rows={6} style={{ width: "100%", boxSizing: "border-box", padding: 12, fontSize: 18, borderRadius: 8 }} />
        <button type="button" onClick={listen} style={{ display: "block", marginTop: 12, padding: 14, width: "100%", borderRadius: 8, background: "#fbbf24", border: 0, fontSize: 18 }}>{listening ? `■ ${t.stop}` : `🎙 ${t.microphone}`}</button>
        <p style={{ color: "#666", fontSize: 13 }}>{t.unavailable}</p>
        {stage === "photos" && <div style={{ marginTop: 16 }}><input aria-label={texts[2]} type="file" accept="image/*" multiple onChange={e => setPhotoNames(Array.from(e.target.files || []).map(f => f.name))} /><p>{photoNames.join(", ")}</p><small>{lang === "de" ? "Dateien werden noch nicht hochgeladen." : lang === "en" ? "Files are not uploaded in this preview." : lang === "cz" ? "Soubory se v náhledu nenahrávají." : lang === "uz" ? "Bu sinovda fayllar yuklanmaydi." : "Fotografije se u ovoj probnoj verziji ne učitavaju na server."}</small></div>}
      </> : <>
        <h2>{questions[4]}</h2>
        {stages.slice(0, 4).map((s, i) => <section key={s} style={{ padding: 12, marginBottom: 10, border: "1px solid #ddd", borderRadius: 8 }}><strong>{texts[i]}</strong><p style={{ whiteSpace: "pre-wrap" }}>{answers[s] || "—"}</p><button onClick={() => setStage(s)}>✎ {t.edit}</button></section>)}
        <p style={{ color: "#b45309" }}>{t.preview}</p>
        <button disabled style={{ padding: 14, width: "100%" }}>{t.confirm}</button>
      </>}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <button disabled={index === 0} onClick={() => setStage(stages[index - 1])}>←</button>
        <button disabled={index === 4} onClick={() => setStage(stages[index + 1])}>{index === 3 ? texts[4] : t.next} →</button>
      </div>
    </main>
  );
}
