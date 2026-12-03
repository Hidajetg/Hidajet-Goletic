"use client";
import { capturePickedFile } from "../lib/capture-picked-files";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { type AppLanguage, readAppLanguage, saveAppLanguage } from "../lib/language";
import "./team-chat.css";
import { useNativeBack } from "../lib/use-native-back";
import { nativePushBridge, syncNativePush, disableNativePush, PushActivationError, type PushFailureCode } from "../lib/native-push-client";

type Room = {
  id:string;kind:"private"|"site"|"announcements";label:string;siteId?:string;peerId?:string;
  unread:number;lastMessageId:string|null;lastSender:string|null;lastAt:string|null;
};
type Worker = {id:string;name:string};
type Attachment = {id:string;original_name:string;kind:"image"|"pdf"|"voice";mime:string;size_bytes:number};
type Message = {
  id:string;roomId:string;senderId:string;senderName:string;
  body:string;createdAt:string;attachment:Attachment|null;
};
type ChatState = "loading"|"ready"|"unavailable";

const WORDS:Record<AppLanguage,Record<string,string>> = {
  de:{title:"Team Chat",sites:"Gruppen",private:"Privat",announcements:"Mitteilungen",
    newChat:"Neuer Privatchat",choose:"Mitarbeiter auswählen",start:"Chat starten",
    empty:"Noch keine Nachrichten",write:"Nachricht schreiben…",send:"Senden",
    attach:"Bild oder PDF",record:"Sprachnachricht",stop:"Aufnahme beenden",
    original:"Original",translated:"Übersetzung",sound:"Ton",voice:"Sprachansage",
    autoTranslate:"Automatisch übersetzen",adminOnly:"Nur Admins können hier schreiben.",
    close:"Zurück",unavailable:"Chat ist in der Testdatenbank noch nicht aktiviert.",
    photo:"Bild ansehen",pdf:"PDF öffnen",audio:"Sprachnachricht hören",
    recording:"Aufnahme läuft",noRecords:"Keine Gespräche",load:"Chat wird geladen…",
    pushOn:"🔔 Push-Benachrichtigungen aktivieren",pushOff:"🔕 Push deaktivieren",
    warning:"Web Push funktioniert in unterstützten Browsern und iPhone-Home-Screen-Apps. Android APK-Benachrichtigungen brauchen eine separate Integration."},
  ba:{title:"Team Chat",sites:"Grupni",private:"Privatno",announcements:"Obavijesti",
    newChat:"Novi privatni razgovor",choose:"Odaberi radnika",start:"Započni razgovor",
    empty:"Još nema poruka",write:"Napiši poruku…",send:"Pošalji",
    attach:"Slika ili PDF",record:"Glasovna poruka",stop:"Završi snimanje",
    original:"Original",translated:"Prijevod",sound:"Zvuk",voice:"Glasovno upozorenje",
    autoTranslate:"Automatski prevodi",adminOnly:"Samo administratori mogu pisati ovdje.",
    close:"Nazad",unavailable:"Chat još nije uključen na testnoj bazi.",
    photo:"Pogledaj sliku",pdf:"Otvori PDF",audio:"Preslušaj glasovnu poruku",
    recording:"Snimanje traje",noRecords:"Nema razgovora",load:"Učitavam chat…",
    pushOn:"🔔 Uključi push obavijesti",pushOff:"🔕 Isključi push obavijesti",
    warning:"Web push radi u podržanim preglednicima i instaliranoj iPhone web-aplikaciji. Android APK treba posebno povezivanje."},
  uz:{title:"Team Chat",sites:"Guruhlar",private:"Shaxsiy",announcements:"E’lonlar",
    newChat:"Yangi shaxsiy suhbat",choose:"Xodimni tanlang",start:"Suhbatni boshlash",
    empty:"Hali xabar yo‘q",write:"Xabar yozing…",send:"Yuborish",
    attach:"Rasm yoki PDF",record:"Ovozli xabar",stop:"Yozishni tugatish",
    original:"Asl matn",translated:"Tarjima",sound:"Ovoz",voice:"Ovozli ogohlantirish",
    autoTranslate:"Avtomatik tarjima",adminOnly:"Bu yerga faqat administrator yoza oladi.",
    close:"Orqaga",unavailable:"Chat hali sinov bazasida yoqilmagan.",
    photo:"Rasmni ko‘rish",pdf:"PDF ochish",audio:"Ovozli xabarni eshitish",
    recording:"Yozilmoqda",noRecords:"Suhbatlar yo‘q",load:"Chat yuklanmoqda…",
    pushOn:"🔔 Push xabarlarini yoqish",pushOff:"🔕 Push xabarlarini o‘chirish",
    warning:"Web push brauzer va iPhone bosh ekranidagi ilovada ishlaydi. Android APK uchun alohida sozlama kerak."},
  cz:{title:"Team Chat",sites:"Skupiny",private:"Soukromé",announcements:"Oznámení",
    newChat:"Nový soukromý chat",choose:"Vyberte pracovníka",start:"Začít konverzaci",
    empty:"Zatím žádné zprávy",write:"Napište zprávu…",send:"Odeslat",
    attach:"Fotka nebo PDF",record:"Hlasová zpráva",stop:"Ukončit nahrávání",
    original:"Originál",translated:"Překlad",sound:"Zvuk",voice:"Hlasové upozornění",
    autoTranslate:"Automatický překlad",adminOnly:"Zde může psát jen administrátor.",
    close:"Zpět",unavailable:"Chat ještě není zapnutý v testovací databázi.",
    photo:"Zobrazit fotku",pdf:"Otevřít PDF",audio:"Přehrát hlasovou zprávu",
    recording:"Nahrávání",noRecords:"Žádné konverzace",load:"Načítání chatu…",
    pushOn:"🔔 Zapnout push oznámení",pushOff:"🔕 Vypnout push oznámení",
    warning:"Web push funguje v podporovaných prohlížečích a nainstalované iPhone webové aplikaci; Android APK potřebuje samostatnou integraci."},
  en:{title:"Team Chat",sites:"Groups",private:"Private",announcements:"Announcements",
    newChat:"New private chat",choose:"Choose worker",start:"Start chat",
    empty:"No messages yet",write:"Write a message…",send:"Send",
    attach:"Photo or PDF",record:"Voice message",stop:"Stop recording",
    original:"Original",translated:"Translation",sound:"Sound",voice:"Spoken alert",
    autoTranslate:"Automatic translation",adminOnly:"Only admins can post here.",
    close:"Back",unavailable:"Chat has not yet been enabled on the test database.",
    photo:"View image",pdf:"Open PDF",audio:"Play voice message",
    recording:"Recording",noRecords:"No conversations",load:"Loading chat…",
    pushOn:"🔔 Enable push notifications",pushOff:"🔕 Disable push notifications",
    warning:"Web push works in supported browsers and iPhone Home Screen apps; the Android APK needs separate native integration."},
};

async function api<T>(url:string,init?:RequestInit):Promise<T>{
  const response=await fetch(url,{credentials:"include",cache:"no-store",...init});
  const data=await response.json().catch(()=>({}));
  if (!response.ok) {
    if (response.status === 401 && url === "/api/team-chat") throw new Error("APP_LOGIN_REQUIRED");
    throw new Error(String(data.error ?? "Server error"));
  }
  return data as T;
}
// Embedded within the existing top-corner chat launcher. Never send messages
// or credentials to a cross-origin window; this only controls panel sizing.
function notifyChatShell(mode: "group-fullscreen" | "compact") {
  if (typeof window !== "undefined" && window.parent !== window) {
    window.parent.postMessage({ type: "solstone-chat-view", mode }, window.location.origin);
  }
}

function postBody(body:unknown):RequestInit {
  return {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)};
}
function stamp(value:string,lang:AppLanguage){
  const locale=lang==="ba"?"bs-BA":lang==="uz"?"uz-UZ":lang==="cz"?"cs-CZ":lang==="en"?"en-GB":"de-AT";
  return new Date(value).toLocaleString(locale,{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
}

// Load the authorized signed media URL once per displayed photo. Older HEIC
// uploads are converted in-memory for Android/Windows browsers.
function ChatPhoto({message,onOpen}:{message:Message;onOpen:()=>void}){
  const [source,setSource]=useState<string|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let cancelled=false;
    let objectUrl:string|null=null;
    const load=async()=>{
      try{
        const response=await fetch("/api/team-chat/media?messageId="+encodeURIComponent(message.id),{
          credentials:"include",cache:"no-store"
        });
        if(!response.ok)throw new Error("Photo unavailable");
        const payload=await response.json() as {url:string;mime?:string;name?:string};
        const heic=/\.hei[cf]$/i.test(message.attachment?.original_name||"") ||
          /image\/hei[cf]/i.test(payload.mime||"");
        if(heic){
          const imageResponse=await fetch(payload.url);
          if(!imageResponse.ok)throw new Error("Photo unavailable");
          const blob=await imageResponse.blob();
          const {heicTo}=await import("heic-to");
          const jpeg=await heicTo({blob,type:"image/jpeg",quality:0.85});
          objectUrl=URL.createObjectURL(jpeg);
          if(!cancelled)setSource(objectUrl);
        }else if(!cancelled)setSource(payload.url);
      }catch{
        if(!cancelled)setFailed(true);
      }
    };
    void load();
    return ()=>{cancelled=true;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[message.id,message.attachment?.original_name]);
  return <button type="button" className="tc-photo" onClick={onOpen}
    aria-label={message.attachment?.original_name||"Foto öffnen"} title="Bild vergrößern">
    {source && !failed?
      <img src={source} alt={message.attachment?.original_name||"Foto"}
        loading="lazy" onError={()=>setFailed(true)}/>:
      <span className="tc-photo-placeholder">{failed?"🖼️ Bild öffnen":"Bild wird geladen…"}</span>}
  </button>;
}

export default function TeamChatPage(){
  const [lang,setLang]=useState<AppLanguage>("ba");
  const [compact,setCompact]=useState(false);
  const [showChatSettings,setShowChatSettings]=useState(false);
  const [state,setState]=useState<ChatState>("loading");
  const [needsAppLogin,setNeedsAppLogin]=useState(false);
  const [error,setError]=useState("");
  const [rooms,setRooms]=useState<Room[]>([]);
  const [workers,setWorkers]=useState<Worker[]>([]);
  const [me,setMe]=useState<Worker & {isAdmin:boolean}|null>(null);
  const [current,setCurrent]=useState<Room|null>(null);
  const [messages,setMessages]=useState<Message[]>([]);
  const [canWrite,setCanWrite]=useState(true);
  const [tab,setTab]=useState<"private"|"site"|"announcements">("site");
  const [targetId,setTargetId]=useState("");
  const [text,setText]=useState("");
  const [file,setFile]=useState<File|null>(null);
  const [busy,setBusy]=useState(false);
  const [isRecording,setIsRecording]=useState(false);
  const [nativeAvailable,setNativeAvailable]=useState(false);
  const [pushEnabled,setPushEnabled]=useState(false);
  const [pushBusy,setPushBusy]=useState(false);
  const [autoTranslate,setAutoTranslate]=useState(false);
  const [showOriginal,setShowOriginal]=useState<Set<string>>(new Set());
  const [translations,setTranslations]=useState<Record<string,string>>({});
  const translateAttempted=useRef(new Set<string>());
  const [preview,setPreview]=useState<{url:string;name:string;kind:string;mime?:string}|null>(null);
  const [previewImage,setPreviewImage]=useState<string|null>(null);
  const [previewImageError,setPreviewImageError]=useState(false);
  // Convert older iPhone HEIC/HEIF attachments locally for browsers without native support.
  useEffect(()=>{
    if(!preview || preview.kind!=="image") {return;}
    const heic=/\.hei[cf](?:$|[?#])/i.test(preview.name) || /image\/hei[cf]/i.test(preview.mime || "");
    if(!heic){setPreviewImage(preview.url);setPreviewImageError(false);return;}
    let cancelled=false;
    let objectUrl:string|null=null;
    setPreviewImage(null);setPreviewImageError(false);
    (async()=>{
      try{
        const response=await fetch(preview.url);
        if(!response.ok) throw new Error("Image download failed");
        const blob=await response.blob();
        const {heicTo}=await import("heic-to");
        const jpeg=await heicTo({blob,type:"image/jpeg",quality:0.9});
        objectUrl=URL.createObjectURL(jpeg);
        if(!cancelled) setPreviewImage(objectUrl);
      }catch(error){
        console.error("HEIC preview conversion failed:",error);
        if(!cancelled) setPreviewImageError(true);
      }
    })();
    return ()=>{cancelled=true;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[preview]);
  const recorder=useRef<MediaRecorder|null>(null);
  const parts=useRef<Blob[]>([]);
  const listEnd=useRef<HTMLDivElement|null>(null);
  const initialSiteSelection=useRef(false);
  const t=WORDS[lang];

  useNativeBack(() => {
    if (preview) { setPreview(null); return true; }
    if (showChatSettings) { setShowChatSettings(false); return true; }
    if (isRecording) { stopRecording(); return true; }
    if (busy) return true;
    if (current) {
      if (text.trim() || file) {
        const ask = {de:"Ungesendete Nachricht verwerfen?",ba:"Odbaciti neposlanu poruku?",en:"Discard unsent message?",uz:"Yuborilmagan xabar o‘chirilsinmi?",cz:"Zahodit neodeslanou zprávu?"}[lang];
        if (!window.confirm(ask)) return true;
      }
      setText(""); setFile(null); setCurrent(null); setMessages([]);
      notifyChatShell("compact");
      return true;
    }
    return false;
  });

  const loadRooms=useCallback(async(silent=false)=>{
    try {
      const payload=await api<{
        rooms:Room[];workers:Worker[];unread:number;
        user:Worker&{isAdmin:boolean};
      }>("/api/team-chat");
      setRooms(payload.rooms);
      setWorkers(payload.workers);
      setMe(payload.user);
      setNeedsAppLogin(false);
      setState("ready");
      if (!silent) setError("");
      window.dispatchEvent(new CustomEvent("solstone-chat-unread",{detail:payload.unread}));
    }catch(e){
      if(e instanceof Error && e.message==="APP_LOGIN_REQUIRED") {
        setNeedsAppLogin(true);
        setRooms([]); setWorkers([]); setMe(null); setCurrent(null); setMessages([]);
        setError("");
        setState("unavailable");
        return;
      }
      if (!silent){setState("unavailable");setError(e instanceof Error?e.message:"Chat error");}
    }
  },[]);

  useEffect(()=>{
    setLang(readAppLanguage("ba"));
    setCompact(new URLSearchParams(window.location.search).get("compact")==="1");
    const native=nativePushBridge();
    setNativeAvailable(!!native);
    if(native) void native.status().then(v=>setPushEnabled(v.enabled)).catch(()=>{});
    // The user must opt in before text is sent to a third-party translator.
    setAutoTranslate(localStorage.getItem("solstone_chat_auto_translate")==="true");
    void loadRooms();
    const onMessage=()=>void loadRooms(true);
    window.addEventListener("solstone-chat-message",onMessage);
    const interval=setInterval(()=>void loadRooms(true),12000);
    return ()=>{clearInterval(interval);window.removeEventListener("solstone-chat-message",onMessage);};
  },[loadRooms]);

  const pushReasons:Record<AppLanguage,Record<PushFailureCode,string>>={
    de:{native:"Android-Push-Modul fehlt.",login:"Bitte mit persönlicher PIN erneut anmelden.",server:"Push-Dienst auf dem Server nicht verfügbar.",permission:"Android-Einstellungen → Apps → Solstone → Benachrichtigungen zulassen.",token:"Firebase konnte das Gerät nicht registrieren.",register:"Server konnte das Gerät nicht speichern.",bind:"Android konnte die Registrierung nicht speichern.",network:"Verbindung zum Server fehlgeschlagen."},
    ba:{native:"Android modul za obavijesti nije dostupan.",login:"Prijavi se ponovo ličnim PIN-om.",server:"Push usluga na serveru nije dostupna.",permission:"Postavke → Aplikacije → Solstone → Obavijesti → Dopusti obavijesti.",token:"Firebase nije uspio registrirati telefon.",register:"Server nije uspio spremiti registraciju telefona.",bind:"Android nije uspio spremiti registraciju.",network:"Veza sa serverom nije uspjela."},
    en:{native:"Android push module missing.",login:"Sign in again with your personal PIN.",server:"Server push service unavailable.",permission:"Settings → Apps → Solstone → Allow notifications.",token:"Firebase could not register the phone.",register:"Server could not save the registration.",bind:"Android could not save the registration.",network:"Server connection failed."},
    cz:{native:"Modul Android push není dostupný.",login:"Přihlaste se znovu osobním PINem.",server:"Push služba serveru není dostupná.",permission:"Nastavení → Aplikace → Solstone → Povolit oznámení.",token:"Firebase nemohl registrovat telefon.",register:"Server nemohl uložit registraci.",bind:"Android nemohl uložit registraci.",network:"Připojení k serveru selhalo."},
    uz:{native:"Android push moduli mavjud emas.",login:"Shaxsiy PIN bilan qayta kiring.",server:"Server push xizmati mavjud emas.",permission:"Sozlamalar → Ilovalar → Solstone → Xabarlarga ruxsat bering.",token:"Firebase telefonni ro‘yxatdan o‘tkaza olmadi.",register:"Server ro‘yxatni saqlay olmadi.",bind:"Android ro‘yxatni saqlay olmadi.",network:"Serverga ulanish muvaffaqiyatsiz."}
  };
  async function toggleNativePush(){
    if(pushBusy)return;
    setPushBusy(true);setError("");
    try{if(pushEnabled){await disableNativePush();setPushEnabled(false);}else{await syncNativePush(true);setPushEnabled(true);}}
    catch(e){setError(e instanceof PushActivationError?pushReasons[lang][e.code]:e instanceof Error?e.message:"Push unavailable");}
    finally{setPushBusy(false);}
  }
  const loadMessages=useCallback(async(roomId:string,quiet=false)=>{
    try {
      const result=await api<{
        room:{canWrite:boolean};messages:Message[];
      }>("/api/team-chat/messages?roomId="+encodeURIComponent(roomId));
      setMessages(result.messages);
      setCanWrite(result.room.canWrite);
      if (!quiet) listEnd.current?.scrollIntoView({behavior:"instant",block:"end"});
      const last=result.messages[result.messages.length-1];
      if (last) await api("/api/team-chat/read",postBody({roomId,throughId:last.id}));
      if (!quiet) void loadRooms(true);
    }catch(e){
      if (!quiet) setError(e instanceof Error?e.message:"Chat error");
    }
  },[loadRooms]);

  useEffect(()=>{
    if (!current || !/^[0-9a-f-]{36}$/i.test(current.id)) return;
    void loadMessages(current.id);
    const onMessage=(event:Event)=>{if((event as CustomEvent<string>).detail===current.id)void loadMessages(current.id,true);};
    window.addEventListener("solstone-chat-message",onMessage);
    const interval=setInterval(()=>void loadMessages(current.id,true),6000);
    return ()=>{clearInterval(interval);window.removeEventListener("solstone-chat-message",onMessage);};
  },[current?.id,loadMessages]);

  // Auto-translate recent text only. Original is always available.
  // Translation requests are per-user/per-language, cached on the server.
  useEffect(()=>{
    if (!autoTranslate || !messages.length) return;
    let cancelled=false;
    const queue=messages.slice(-16).filter((m)=>
      m.body.trim() && !translations[m.id+":"+lang] &&
      !translateAttempted.current.has(m.id+":"+lang));
    const run=async()=>{
      for (const item of queue) {
        if (cancelled) break;
        const key=item.id+":"+lang;
        translateAttempted.current.add(key);
        try {
          const result=await api<{translated:string}>("/api/team-chat/translate",
            postBody({messageId:item.id,lang}));
          if (!cancelled) setTranslations((prev)=>({...prev,[key]:result.translated}));
        }catch{
          // Keep original if no translation provider is configured.
          break;
        }
      }
    };
    void run();
    return ()=>{cancelled=true;};
  },[autoTranslate,messages,lang]);

  async function chooseRoom(room:Room){
    setError("");
    setFile(null);setPreview(null);setMessages([]);setText("");
    try{
      let real=room;
      if (room.id==="announcements" || room.id.startsWith("site:")) {
        const result=await api<{id:string}>("/api/team-chat",postBody({
          kind:room.kind,...(room.kind==="site"?{siteId:room.siteId}:{}),
        }));
        real={...room,id:result.id};
      }
      setCurrent(real);
      setTab(real.kind);
      notifyChatShell(real.kind === "site" ? "group-fullscreen" : "compact");
    }catch(e){setError(e instanceof Error?e.message:"Chat error");}
  }

  async function createPrivate(){
    if (!targetId) return;
    setError("");
    try{
      const result=await api<{id:string}>("/api/team-chat",
        postBody({kind:"private",targetWorkerId:targetId}));
      const worker=workers.find((w)=>w.id===targetId);
      const room:Room={id:result.id,kind:"private",peerId:targetId,label:worker?.name ?? "Privat",
        unread:0,lastMessageId:null,lastSender:null,lastAt:null};
      setCurrent(room);setTab("private");notifyChatShell("compact");
      void loadRooms(true);
    }catch(e){setError(e instanceof Error?e.message:"Chat error");}
  }

  async function send(){
    if (!current || (!text.trim()&&!file) || busy || !canWrite) return;
    setBusy(true);setError("");
    try{
      let uploadId:string|null=null;
      if (file) {
        // HEIC/HEIF is not reliably rendered on Android, Windows or in webviews.
        // Upload JPEG instead so newly sent iPhone photos work everywhere.
        let uploadFile=file;
        const heic=/\.hei[cf]$/i.test(file.name) || /image\/hei[cf]/i.test(file.type);
        if(heic){
          const {heicTo}=await import("heic-to");
          const converted=await heicTo({blob:file,type:"image/jpeg",quality:0.9});
          uploadFile=new File([converted],file.name.replace(/\.hei[cf]$/i,"")+".jpg",{type:"image/jpeg"});
        }
        const ext=uploadFile.name.toLowerCase().split(".").pop() || "";
        const inferred:Record<string,string>={heic:"image/heic",heif:"image/heif",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",pdf:"application/pdf"};
        const reported=uploadFile.type.split(";")[0].toLowerCase();
        const mime=(!reported || reported==="application/octet-stream" || reported==="image/heic" || reported==="image/heif") ? (inferred[ext] || reported) : reported;
        if (!mime || !uploadFile.size) throw new Error("Ungültige Datei / Neispravna datoteka.");
        const signed=await api<{uploadId:string;path:string;token:string}>(
          "/api/team-chat/media",postBody({
            roomId:current.id,name:uploadFile.name,mime,size:uploadFile.size,
          }));
        const {error:uploadError}=await supabase.storage.from("solstone-team-chat")
          .uploadToSignedUrl(signed.path,signed.token,uploadFile,{contentType:mime});
        if(uploadError) throw uploadError;
        uploadId=signed.uploadId;
      }
      await api("/api/team-chat/messages",postBody({
        roomId:current.id,text:text.trim(),uploadId,
      }));
      setText("");setFile(null);
      await loadMessages(current.id);
      void loadRooms(true);
      setTimeout(()=>listEnd.current?.scrollIntoView({behavior:"smooth"}),50);
    }catch(e){setError(e instanceof Error?e.message:"Poruka nije poslana.");}
    finally{setBusy(false);}
  }

  async function startRecording(){
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined") {
      setError("Ovaj telefon ne podržava snimanje iz web aplikacije.");return;
    }
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const mime=["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(
        (item)=>MediaRecorder.isTypeSupported(item)) || "";
      const mr=new MediaRecorder(stream,mime?{mimeType:mime}:{});
      recorder.current=mr;parts.current=[];
      mr.ondataavailable=(event)=>{if(event.data.size)parts.current.push(event.data);};
      mr.onstop=()=>{
        const contentType=(mr.mimeType || "audio/webm").split(";")[0];
        const blob=new Blob(parts.current,{type:contentType});
        const ext=contentType==="audio/mp4"?"m4a":"webm";
        if(blob.size>0) setFile(new File([blob],"Solstone-Sprachnachricht."+ext,{type:contentType}));
        stream.getTracks().forEach((track)=>track.stop());
        setIsRecording(false);
      };
      mr.start(250);setIsRecording(true);
    }catch(e){
      setError(e instanceof Error?e.message:"Mikrofon nije dostupan.");
    }
  }
  function stopRecording(){if(recorder.current?.state==="recording") recorder.current.stop();}

  async function openAttachment(message:Message){
    setError("");
    try{
      const result=await api<{url:string;kind:string;name:string;mime?:string}>(
        "/api/team-chat/media?messageId="+encodeURIComponent(message.id));
      setPreview(result);
    }catch(e){setError(e instanceof Error?e.message:"Prilog nije dostupan.");}
  }

  function settings(key:string,value:boolean){
    localStorage.setItem(key,String(value));
    if(key==="solstone_chat_auto_translate")setAutoTranslate(value);
    if(key==="solstone_chat_auto_translate"&&value)translateAttempted.current.clear();
  }

  function setLanguage(nextLanguage:AppLanguage) {
    saveAppLanguage(nextLanguage);
    setLang(nextLanguage);
  }

  useEffect(() => {
    if (state !== "ready" || initialSiteSelection.current || current || !rooms.length) return;
    const roomId = new URLSearchParams(window.location.search).get("roomId");
    if (roomId && /^[0-9a-f-]{36}$/i.test(roomId)) {
      initialSiteSelection.current = true;
      const room = rooms.find((entry) => entry.id === roomId);
      if (room) void chooseRoom(room);
      else setError("Nemaš pristup ovom razgovoru.");
      return;
    }
    const siteId=new URLSearchParams(window.location.search).get("siteId");
    if (!siteId) return;
    initialSiteSelection.current=true;
    if (!/^\d+$/.test(siteId)) return;
    const siteRoom=rooms.find((room)=>room.kind==="site" && room.siteId===siteId);
    if (siteRoom) void chooseRoom(siteRoom);
    else setError("Nemaš pristup razgovoru ove Baustelle.");
  },[state,rooms,current]);


  // No PIN form inside chat. If an old or expired session has no verified
  // chat credential, use the ordinary application login once.
  if (needsAppLogin) {
    const loginText = {
      de: ["Bitte melde dich einmal mit deinem persönlichen PIN in der Solstone-App an. Danach öffnet sich der Chat ohne zusätzliche Anmeldung.", "Zur App-Anmeldung"],
      ba: ["Prijavi se jednom u Solstone aplikaciju svojim ličnim PIN-om. Nakon toga chat se otvara bez dodatne prijave.", "Prijava u aplikaciju"],
      en: ["Sign in once to the Solstone app with your personal PIN. Chat then opens without a separate login.", "App sign-in"],
      uz: ["Solstone ilovasiga shaxsiy PIN bilan bir marta kiring. Keyin chat alohida kirishsiz ochiladi.", "Ilovaga kirish"],
      cz: ["Přihlaste se jednou do aplikace Solstone osobním PINem. Poté se chat otevře bez dalšího přihlášení.", "Přihlášení do aplikace"],
    }[lang];
    return <main className={"tc-root"+(compact?" tc-compact":"")}>
      <header className="tc-header">
        <Link href="/dashboard" className="tc-back" aria-label={t.close}>←</Link>
        <h1>💬 {t.title}</h1>
      </header>
      <div className="tc-empty" style={{display:"grid",gap:16,padding:20}}>
        <p>{loginText[0]}</p>
        <a href="/login?reauth=chat" target="_top" style={{padding:12,background:"#2563eb",borderRadius:8,color:"white",textAlign:"center"}}>{loginText[1]}</a>
      </div>
    </main>;
  }

  const filtered=rooms.filter((r)=>r.kind===tab);
  const possible=workers.filter((w)=>w.id!==me?.id);

  return (
    <main className={"tc-root"+(compact?" tc-compact":"")}>
      <header className="tc-header">
        <Link href="/dashboard" className="tc-back" aria-label="Nazad na početnu">←</Link>
        <h1>💬 {t.title}</h1>
        <button type="button" className="tc-settings-button"
          aria-label="Postavke chata" aria-expanded={showChatSettings}
          onClick={()=>setShowChatSettings(value=>!value)}>⚙</button>
      </header>

      {showChatSettings && <div className="tc-settings tc-settings-open">
        {nativeAvailable && <button type="button" disabled={pushBusy} aria-pressed={pushEnabled} onClick={()=>void toggleNativePush()}>{pushBusy?"…":pushEnabled?t.pushOff:t.pushOn}</button>}
        <label><input type="checkbox" checked={autoTranslate}
          onChange={(e)=>settings("solstone_chat_auto_translate",e.target.checked)}/> 🌐 {t.autoTranslate}</label>
        <label className="tc-lang">
          🌐
          <select aria-label="Jezik chata: DE, BA, UZ, CZ, EN"
            value={lang} onChange={event=>setLanguage(event.target.value as AppLanguage)}>
            <option value="de">DE</option>
            <option value="ba">BA</option>
            <option value="uz">UZ</option>
            <option value="cz">CZ</option>
            <option value="en">EN</option>
          </select>
        </label>
      </div>}

      {error && <div className="tc-error" role="alert">{error}</div>}
      {state==="loading" && <p className="tc-muted">{t.load}</p>}
      {state==="unavailable" && <div className="tc-empty">{t.unavailable}</div>}

      {state==="ready" && <div className="tc-layout">
        <aside className={"tc-sidebar"+(current?" tc-mobile-hide":"")}>
          <nav className="tc-tabs" aria-label="Chat topics">
            {(["site","private","announcements"] as const).map((kind)=>{
              const labels={site:t.sites,private:t.private,announcements:t.announcements};
              const unread=rooms.filter((r)=>r.kind===kind).reduce((a,r)=>a+r.unread,0);
              return <button key={kind} className={tab===kind?"tc-selected":""}
                onClick={()=>{setTab(kind);notifyChatShell(kind==="site"?"group-fullscreen":"compact");}}>{labels[kind]} {unread>0 && <b>{unread}</b>}</button>;
            })}
          </nav>
          {tab==="private" && <div className="tc-new">
            <label htmlFor="tc-worker">{t.newChat}</label>
            <select id="tc-worker" value={targetId} onChange={(e)=>setTargetId(e.target.value)}>
              <option value="">{t.choose}</option>
              {possible.map((worker)=><option key={worker.id} value={worker.id}>{worker.name}</option>)}
            </select>
            <button type="button" disabled={!targetId} onClick={()=>void createPrivate()}>{t.start}</button>
          </div>}
          <div className="tc-room-list">
            {filtered.length===0 && <p className="tc-muted">{t.noRecords}</p>}
            {filtered.map((room)=>
              <button key={room.id} type="button"
                className={"tc-room"+(current?.id===room.id?" tc-current":"")}
                onClick={()=>void chooseRoom(room)}>
                <span className="tc-room-name">{room.label}</span>
                <span className="tc-room-meta">
                  {room.lastAt ? stamp(room.lastAt,lang) : " "}
                  {room.unread>0 && <b className="tc-count">{room.unread}</b>}
                </span>
                {room.lastSender && <small>{room.lastSender}</small>}
              </button>)}
          </div>
        </aside>

        <section className={"tc-conversation"+(!current?" tc-mobile-hide":"")} aria-label="Conversation">
          {!current ? <div className="tc-empty">{t.choose}</div> : <>
            <div className="tc-thread-title">
              <button type="button" onClick={()=>{setCurrent(null);setMessages([]);}}
                className="tc-back-thread">{t.close}</button>
              <strong style={{flex:1}}>{current.label}</strong>

            </div>
            <div className="tc-message-list">
              {messages.length===0 && <div className="tc-muted tc-center">{t.empty}</div>}
              {messages.map((message)=>{
                const mine=message.senderId===me?.id;
                const translation=translations[message.id+":"+lang];
                const showTranslation=autoTranslate && !!translation &&
                  !showOriginal.has(message.id) && translation!==message.body;
                return <article key={message.id}
                  className={"tc-message "+(mine?"tc-mine":"tc-other")}>
                  <div className="tc-message-head">
                    <strong>{message.senderName}</strong>
                    <time>{stamp(message.createdAt,lang)}</time>
                  </div>
                  {message.body && <p className="tc-message-text">
                    {showTranslation?translation:message.body}
                  </p>}
                  {translation && translation!==message.body && <button
                    className="tc-trans-toggle" type="button"
                    onClick={()=>{
                      setShowOriginal((prev)=>{
                        const next=new Set(prev);
                        if(next.has(message.id))next.delete(message.id);else next.add(message.id);
                        return next;
                      });
                    }}>
                    {showTranslation?t.original:t.translated}
                  </button>}
                  {message.attachment?.kind==="image" &&
                    <ChatPhoto message={message} onOpen={()=>void openAttachment(message)}/>}
                  {message.attachment && message.attachment.kind!=="image" &&
                    <button type="button" className="tc-attachment"
                      onClick={()=>void openAttachment(message)}>
                      {message.attachment.kind==="pdf"?"📄 "+t.pdf:"🎤 "+t.audio}
                      <small>{message.attachment.original_name}</small>
                    </button>}
                </article>;
              })}
              <div ref={listEnd}/>
            </div>
            {!canWrite && <div className="tc-muted tc-admin-only">{t.adminOnly}</div>}
            {canWrite && <div className="tc-compose">
              {file && <div className="tc-file">
                📎 {file.name} · {(file.size/1024/1024).toFixed(1)} MB
                <button type="button" onClick={()=>setFile(null)} aria-label="Remove attachment">×</button>
              </div>}
              {isRecording && <div className="tc-recording">🔴 {t.recording}</div>}
              <div className="tc-compose-line">
                <label className="tc-upload" title={t.attach} aria-label={t.attach}>
                  📎
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/heic-sequence,image/heif-sequence,.heic,.heif,application/pdf"
                    onChange={async (e)=>{const selected=Array.from(e.currentTarget.files || []);e.currentTarget.value="";try{setFile(await capturePickedFile(selected));}catch(error){setError(String(error));}}}/>
                </label>
                <textarea value={text} placeholder={t.write} rows={1}
                  onChange={(e)=>setText(e.target.value)}
                  onKeyDown={(e)=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();void send();}}}/>
                <button type="button" className="tc-record" title={isRecording?t.stop:t.record}
                  aria-label={isRecording?t.stop:t.record} disabled={busy}
                  onClick={()=>isRecording?stopRecording():void startRecording()}>
                  {isRecording?"⏹":"🎙️"}
                </button>
                <button className="tc-send" title={t.send} aria-label={t.send}
                  disabled={busy||isRecording||(!text.trim()&&!file)}
                  type="button" onClick={()=>void send()}>
                  {busy?"…":"➤"}
                </button>
              </div>
            </div>}
          </>}
        </section>
      </div>}
      {preview && <div className="tc-preview-layer" role="dialog" aria-label={preview.name}>
        <div className="tc-preview-content">
          <div className="tc-preview-head">
            <strong>{preview.name}</strong>
            <button type="button" onClick={()=>setPreview(null)}>✕</button>
          </div>
          {preview.kind==="image" && <>
            {previewImage ? <img src={previewImage} alt={preview.name} onError={()=>setPreviewImageError(true)}/> :
              !previewImageError ? <p className="tc-muted">Bild wird vorbereitet / Slika se priprema…</p> : null}
            {previewImageError && <p className="tc-muted">Vorschau nicht verfügbar / Pregled nije dostupan. Otvori original ispod.</p>}
          </>}
          {preview.kind==="voice" && <audio src={preview.url} controls autoPlay/>}
          {preview.kind==="pdf" && <div className="tc-preview-pdf">
            <a href={preview.url} target="_blank" rel="noopener noreferrer">{t.pdf} ↗</a>
            <iframe src={preview.url} title={preview.name}/>
          </div>}
          <a href={preview.url} target="_blank" rel="noopener noreferrer">↗ {preview.name}</a>
        </div>
      </div>}
    </main>
  );
}
