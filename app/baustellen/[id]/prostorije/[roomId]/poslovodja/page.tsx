"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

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
const speechLang: Record<string, string> = { ba: "bs-BA", de: "de-DE", uz: "uz-UZ", en: "en-US", cz: "cs-CZ" };
export default function PoslovodjaPage() {
  const params = useParams();
  const siteId = String(params.id);
  const roomId = String(params.roomId);
  const [lang, setLang] = useState("ba");
  const [stage, setStage] = useState<Stage>("productivity");
  const [answers, setAnswers] = useState<Record<Stage, string>>({ productivity: "", material: "", photos: "", hours: "", review: "" });
  const [listening, setListening] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem("lang") || "ba";
    setLang(labels[saved] ? saved : "ba");
    return () => recognition.current?.stop();
  }, []);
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
  return (
    <main style={{ maxWidth: 660, margin: "0 auto", padding: 20, fontFamily: "Arial, sans-serif" }}>
      <Link href={`/baustellen/${siteId}/prostorije/${roomId}`}>← {lang === "de" ? "Zurück" : "Nazad"}</Link>
      <header style={{ textAlign: "center", margin: "24px 0" }}>
        <div aria-hidden="true" style={{ fontSize: 52 }}>👷</div>
        <h1 style={{ color: "#d97706", margin: 4 }}>{lang === "de" ? "Vorarbeiter" : "Poslovođa"}</h1>
        <p style={{ color: "#777" }}>{lang === "de" ? "Testversion – keine Speicherung" : "Testna verzija – bez spremanja podataka"}</p>
      </header>
      <nav aria-label="Koraci" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
        {stages.map((s, i) => <button key={s} onClick={() => { recognition.current?.stop(); setListening(false); setStage(s); }} style={{ border: "1px solid #ccc", borderRadius: 16, padding: "8px 10px", background: s === stage ? "#fbbf24" : "#fff" }}>{i + 1}. {texts[i]}</button>)}
      </nav>
      {stage !== "review" ? <>
        <h2>{texts[index]}</h2>
        <p>{questions[index]}</p>
        <textarea aria-label={texts[index]} value={answers[stage]} onChange={e => setAnswers(a => ({ ...a, [stage]: e.target.value }))} rows={6} style={{ width: "100%", boxSizing: "border-box", padding: 12, fontSize: 18, borderRadius: 8 }} />
        <button type="button" onClick={listen} style={{ display: "block", marginTop: 12, padding: 14, width: "100%", borderRadius: 8, background: "#fbbf24", border: 0, fontSize: 18 }}>{listening ? "■ Stop" : "🎙 Mikrofon"}</button>
        <p style={{ color: "#666", fontSize: 13 }}>Mikrofon radi samo ako ga podržava preglednik. Tekst se može i ručno ispraviti.</p>
      </> : <>
        <h2>{questions[4]}</h2>
        {stages.slice(0, 4).map((s, i) => <section key={s} style={{ padding: 12, marginBottom: 10, border: "1px solid #ddd", borderRadius: 8 }}><strong>{texts[i]}</strong><p style={{ whiteSpace: "pre-wrap" }}>{answers[s] || "—"}</p><button onClick={() => setStage(s)}>✎</button></section>)}
        <p style={{ color: "#b45309" }}>Njemački službeni zapis i spremanje bit će omogućeni tek nakon povezivanja s provjerenim AI servisom i potvrdom radnika. Ovaj prikaz ništa ne sprema.</p>
        <button disabled style={{ padding: 14, width: "100%" }}>Potvrdi – uskoro</button>
      </>}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 24 }}>
        <button disabled={index === 0} onClick={() => setStage(stages[index - 1])}>←</button>
        <button disabled={index === 4} onClick={() => setStage(stages[index + 1])}>{index === 3 ? texts[4] : "Dalje"} →</button>
      </div>
    </main>
  );
}
