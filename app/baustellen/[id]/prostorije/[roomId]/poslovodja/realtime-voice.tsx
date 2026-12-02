"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import styles from "./page.module.css";

export type PoslovodjaVoiceHandle = { toggle: () => void };
type Status = "idle" | "connecting" | "active";

const spokenLanguages: Record<string, string> = {
  ba: "Bosnian (ijekavian)", de: "German (Austria)", uz: "Uzbek", cz: "Czech", en: "English",
};
const spokenQuestions: Record<string, Record<string, string>> = {
  ba: {
    productivity: "Ispričaj mi šta si danas radio. Slušam.",
    material: "Reci koje si materijale danas koristio ili uzeo. Slušam.",
    photos: "Reci šta želiš zabilježiti uz fotografije. Slušam.",
    hours: "Ispričaj kada si danas radio i koju si pauzu imao. Slušam.",
    review: "Reci ako nešto treba ispraviti u nacrtu. Slušam.",
  },
  de: {
    productivity: "Erzähl mir, was du heute gearbeitet hast. Ich höre zu.",
    material: "Erzähl mir, welche Materialien du benutzt oder geholt hast. Ich höre zu.",
    photos: "Erzähl mir, was du zu den Fotos festhalten möchtest. Ich höre zu.",
    hours: "Erzähl mir, wann du gearbeitet hast und welche Pause du gemacht hast. Ich höre zu.",
    review: "Sag mir, falls du etwas im Entwurf korrigieren möchtest. Ich höre zu.",
  },
  uz: {
    productivity: "Bugun nimalar qilganingizni aytib bering. Men tinglayapman.",
    material: "Bugun qaysi materiallarni ishlatganingiz yoki olganingizni ayting. Men tinglayapman.",
    photos: "Rasmlar haqida nima qayd etmoqchi ekaningizni ayting. Men tinglayapman.",
    hours: "Bugun qachon ishlaganingiz va tanaffusingiz haqida ayting. Men tinglayapman.",
    review: "Qoralamada nimanidir tuzatmoqchi bo‘lsangiz, ayting. Men tinglayapman.",
  },
  cz: {
    productivity: "Povězte mi, co jste dnes dělal. Poslouchám.",
    material: "Povězte mi, jaké materiály jste použil nebo odebral. Poslouchám.",
    photos: "Povězte mi, co chcete zaznamenat k fotografiím. Poslouchám.",
    hours: "Povězte mi, kdy jste dnes pracoval a jakou jste měl přestávku. Poslouchám.",
    review: "Řekněte mi, pokud chcete něco v návrhu opravit. Poslouchám.",
  },
  en: {
    productivity: "Tell me what you worked on today. I'm listening.",
    material: "Tell me which materials you used or took today. I'm listening.",
    photos: "Tell me what you want to record about the photos. I'm listening.",
    hours: "Tell me when you worked today and what break you had. I'm listening.",
    review: "Tell me if anything in the draft needs correcting. I'm listening.",
  },
};
type Connection = {
  pc: RTCPeerConnection;
  microphone: MediaStream;
  audio: HTMLAudioElement;
  channel: RTCDataChannel;
  timeout: number | null;
};
type Props = {
  siteId: string;
  roomId: string;
  language: string;
  stage: string;
  onWorkerTranscript: (text: string) => void;
  onSessionStart?: () => void;
};

const PoslovodjaRealtimeVoice = forwardRef<PoslovodjaVoiceHandle, Props>(function PoslovodjaRealtimeVoice({
  siteId, roomId, language, stage, onWorkerTranscript, onSessionStart,
}, ref) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [workerText, setWorkerText] = useState("");
  const [assistantText, setAssistantText] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const connection = useRef<Connection | null>(null);
  const connecting = useRef<AbortController | null>(null);
  const onWorkerTranscriptRef = useRef(onWorkerTranscript);

  useEffect(() => { onWorkerTranscriptRef.current = onWorkerTranscript; }, [onWorkerTranscript]);

  const disconnect = useCallback((updateStatus = true) => {
    connecting.current?.abort();
    connecting.current = null;
    const active = connection.current;
    connection.current = null;
    if (active) {
      if (active.timeout !== null) window.clearTimeout(active.timeout);
      try { active.channel.close(); } catch { /* already closed */ }
      active.microphone.getTracks().forEach(track => track.stop());
      try { active.pc.close(); } catch { /* already closed */ }
      active.audio.pause();
      active.audio.srcObject = null;
    }
    if (updateStatus) setStatus("idle");
  }, []);

  useEffect(() => () => disconnect(false), [disconnect]);
  // One site, room, language and section per voice conversation.
  useEffect(() => { disconnect(); }, [siteId, roomId, language, stage, disconnect]);

  async function connect() {
    if (status !== "idle" || connecting.current) return;
    onSessionStart?.();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setError("");
    setWorkerText("");
    setAssistantText("");
    setTimedOut(false);
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
      setError(language === "de" ? "Dieses Gerät unterstützt WebRTC/Mikrofon nicht." : "Ovaj uređaj ne podržava WebRTC ili mikrofon.");
      return;
    }
    const abort = new AbortController();
    connecting.current = abort;
    setStatus("connecting");
    try {
      const sessionResponse = await fetch("/api/poslovodja/realtime-token", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, roomId, language, stage }),
        signal: abort.signal,
      });
      const session = await sessionResponse.json().catch(() => ({})) as { value?: string; error?: string };
      if (!sessionResponse.ok || !session.value)
        throw new Error(session.error || "Glasovna sesija nije dostupna.");

      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (abort.signal.aborted) {
        microphone.getTracks().forEach(track => track.stop());
        return;
      }

      const pc = new RTCPeerConnection();
      const audio = new Audio();
      audio.autoplay = true;
      const channel = pc.createDataChannel("oai-events");
      const resource: Connection = { pc, microphone, audio, channel, timeout: null };
      connection.current = resource;

      const track = microphone.getAudioTracks()[0];
      if (!track) throw new Error("Nije pronađen aktivan mikrofon.");
      pc.addTrack(track, microphone);
      pc.ontrack = (event: RTCTrackEvent) => {
        audio.srcObject = event.streams[0] || new MediaStream([event.track]);
        void audio.play().catch(() => setError(language === "de"
          ? "Ton blockiert. Bitte auf 'Ton abspielen' tippen."
          : "Zvuk je blokiran. Dodirni 'Pusti zvuk'."));
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          disconnect();
          setError(language === "de" ? "Sprachverbindung unterbrochen." : "Glasovna veza je prekinuta.");
        }
      };
      channel.onmessage = (message: MessageEvent<string>) => {
        let event: { type?: string; transcript?: string; delta?: string; error?: { message?: string } };
        try { event = JSON.parse(message.data); } catch { return; }
        if (event.type === "conversation.item.input_audio_transcription.completed" && event.transcript) {
          setWorkerText(event.transcript);
          onWorkerTranscriptRef.current(event.transcript);
        } else if (event.type === "response.output_audio_transcript.delta" && event.delta) {
          setAssistantText(previous => previous + event.delta);
        } else if (event.type === "response.output_audio_transcript.done" && event.transcript) {
          setAssistantText(event.transcript);
        } else if (event.type === "response.created") {
          setAssistantText("");
        } else if (event.type === "error") {
          setError(event.error?.message || "Greška glasovne veze.");
        }
      };
      channel.onopen = () => {
        if (connection.current !== resource) return;
        setStatus("active");
        channel.send(JSON.stringify({
          type: "response.create",
          response: {
            instructions: "Speak ONLY " + (spokenLanguages[language] || spokenLanguages.ba) +
              ". You are a calm male foreman. Start with this single, brief invitation in the selected language: " +
              (spokenQuestions[language]?.[stage] || spokenQuestions.ba[stage] || spokenQuestions.ba.productivity) +
              " Then stop speaking and listen attentively. The worker may freely describe the whole workday in several sentences. " +
              "Do not interrupt, repeat their answers, ask about breaks for each afternoon activity, or run a checklist. " +
              "Ask only one truly necessary clarification for missing or contradictory information. " +
              "Never switch languages because of German catalog names. Nothing is saved during this voice preview.",
          },
        }));
        // A bounded Preview demonstration prevents forgotten connections.
        resource.timeout = window.setTimeout(() => {
          disconnect();
          setTimedOut(true);
        }, 5 * 60 * 1000);
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const answerResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + session.value,
          "Content-Type": "application/sdp",
        },
        body: offer.sdp,
        signal: abort.signal,
      });
      if (!answerResponse.ok)
        throw new Error("OpenAI WebRTC nije povezan (status " + answerResponse.status + ").");
      await pc.setRemoteDescription({ type: "answer", sdp: await answerResponse.text() });
      connecting.current = null;
    } catch (reason) {
      const canceled = abort.signal.aborted;
      disconnect();
      if (!canceled) {
        const name = reason instanceof Error ? reason.name : "";
        const message = reason instanceof Error ? reason.message : String(reason);
        setError(name === "NotAllowedError"
          ? (language === "de" ? "Bitte Mikrofon-Zugriff erlauben." : "Dopusti pristup mikrofonu u pregledniku.")
          : name === "NotFoundError"
          ? (language === "de" ? "Kein Mikrofon gefunden." : "Mikrofon nije pronađen.")
          : message);
      }
    }
  }

  useImperativeHandle(ref, () => ({ toggle: () => {
    if (connection.current) disconnect();
    else if (!connecting.current) void connect();
  } }));

  return (
    <div className={styles.voiceControl}>
      <div className={styles.actions}>
        <button type="button" className={status === "active" ? styles.micActive : styles.mic}
          disabled={status === "connecting"}
          onClick={() => { if (status === "active") disconnect(); else void connect(); }}>
          {status === "connecting"
            ? (language === "de" ? "Verbinden…" : "Povezivanje…")
            : status === "active"
            ? (language === "de" ? "■ Gespräch beenden" : "■ Završi razgovor")
            : (language === "de" ? "🎙 KI-Gespräch starten" : "🎙 Pokreni AI razgovor")}
        </button>
        {status === "active" && <button type="button" onClick={() => {
          void connection.current?.audio.play().catch(() => setError("Zvučni izlaz nije dostupan."));
        }}>{language === "de" ? "🔊 Ton abspielen" : "🔊 Pusti zvuk"}</button>}
      </div>
      <p className={styles.status} aria-live="polite">
        {status === "active"
          ? (language === "de" ? "● Verbunden. Jetzt frei sprechen – die KI antwortet automatisch." : "● Povezano. Govori slobodno, AI automatski odgovara.")
          : status === "connecting"
          ? (language === "de" ? "Sichere Sprachverbindung wird gestartet…" : "Pokretanje sigurne glasovne veze…")
          : (language === "de" ? "Test: OpenAI verarbeitet Audio erst nach deinem Start. Kein Speichern." : "Test: OpenAI obrađuje govor tek nakon pokretanja. Ništa se ne sprema.")}
        {status === "active" && " · max. 5 min"}
      </p>
      {timedOut && <p className={styles.status}>5 min – {language === "de" ? "Test beendet." : "Test završen."}</p>}
      {workerText && <p className={styles.status}><b>{language === "de" ? "Du" : "Radnik"}:</b> {workerText}</p>}
      {assistantText && <p className={styles.status}><b>Poslovođa:</b> {assistantText}</p>}
      {error && <p className={styles.warning} role="alert">{error}</p>}
    </div>
  );
});
export default PoslovodjaRealtimeVoice;
