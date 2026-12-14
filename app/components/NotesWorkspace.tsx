"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import type {CSSProperties,FormEvent} from "react";
import {supabase} from "../lib/supabase";
import {readAppLanguage} from "../lib/language";

type Scope="private"|"site"|"all";
type Site={id:number;naziv:string;status?:string};
type Note={id:number;scope:Scope;worker_id:number;baustelle_id:number|null;title:string;body:string;images:string[];audioUrl:string|null;remind_at:string|null;reminded_at:string|null;acknowledged_at:string|null;completed_at:string|null;created_at:string;author?:string;mine?:boolean;read_at?:string|null};
type Props={fixedSiteId?:string;compact?:boolean};
const dictionary:Record<string,Record<string,string>>={
 ba:{mine:"Privatne napomene",site:"Napomene za gradilište",new:"Nova napomena",choose:"Odaberi gradilište",optional:"Gradilište (neobavezno)",required:"Gradilište",title:"Naslov",body:"Tekst napomene",photo:"Dodaj slike",audio:"Glasovna napomena",record:"Snimi glas",stop:"Zaustavi snimanje",recording:"Snimanje traje…",uploadAudio:"Ili odaberi audio datoteku",remind:"Podsjeti me na telefonu",date:"Datum",time:"Vrijeme",defaultTime:"Početno vrijeme je 07:00, možeš ga promijeniti.",save:"Spremi napomenu",saving:"Spremam…",edit:"Uredi",remove:"Obriši",cancel:"Odustani",empty:"Nema napomena.",notified:"Podsjetnik",due:"Podsjetnik je dospio",ack:"Pročitano",done:"Urađeno",reopen:"Ponovo otvori",created:"Napisano",attachments:"Prilozi",photoCount:"slika",error:"Napomene se ne mogu učitati.",permission:"Za obavijest na telefonu uključi obavijesti za Solstone.",audioUnavailable:"Mikrofon nije dostupan. Možeš odabrati audio datoteku.",deleteConfirm:"Obrisati ovu napomenu?",uploadFailed:"Napomena je spremljena, ali prilog nije. Otvori uređivanje i pošalji prilog ponovo.",today:"Danas"},
 de:{mine:"Private Notizen",site:"Baustellen-Notizen",new:"Neue Notiz",choose:"Baustelle auswählen",optional:"Baustelle (optional)",required:"Baustelle",title:"Titel",body:"Notiztext",photo:"Bilder hinzufügen",audio:"Sprachnotiz",record:"Aufnehmen",stop:"Aufnahme stoppen",recording:"Aufnahme läuft…",uploadAudio:"Oder Audiodatei auswählen",remind:"Auf dem Telefon erinnern",date:"Datum",time:"Uhrzeit",defaultTime:"Standard: 07:00 Uhr. Du kannst die Uhrzeit ändern.",save:"Notiz speichern",saving:"Speichern…",edit:"Bearbeiten",remove:"Löschen",cancel:"Abbrechen",empty:"Noch keine Notizen.",notified:"Erinnerung",due:"Erinnerung ist fällig",ack:"Gelesen",done:"Erledigt",reopen:"Wieder öffnen",created:"Erstellt",attachments:"Anhänge",photoCount:"Bilder",error:"Notizen konnten nicht geladen werden.",permission:"Für Erinnerungen Benachrichtigungen für Solstone aktivieren.",audioUnavailable:"Mikrofon nicht verfügbar. Bitte eine Audiodatei auswählen.",deleteConfirm:"Notiz löschen?",uploadFailed:"Notiz gespeichert, Anhang fehlt. Bitte beim Bearbeiten erneut hochladen.",today:"Heute"},
 en:{mine:"Private notes",site:"Site notes",new:"New note",choose:"Choose site",optional:"Site (optional)",required:"Site",title:"Title",body:"Note",photo:"Add photos",audio:"Voice note",record:"Record voice",stop:"Stop recording",recording:"Recording…",uploadAudio:"Or choose an audio file",remind:"Remind me on my phone",date:"Date",time:"Time",defaultTime:"Default 7:00 AM; you can change it.",save:"Save note",saving:"Saving…",edit:"Edit",remove:"Delete",cancel:"Cancel",empty:"No notes yet.",notified:"Reminder",due:"Reminder is due",ack:"Read",done:"Done",reopen:"Reopen",created:"Created",attachments:"Attachments",photoCount:"photos",error:"Notes could not be loaded.",permission:"Enable Solstone notifications for phone reminders.",audioUnavailable:"Microphone unavailable. Choose an audio file.",deleteConfirm:"Delete this note?",uploadFailed:"Note saved, but attachment failed. Edit to retry the upload.",today:"Today"},
 cz:{mine:"Soukromé poznámky",site:"Poznámky ke stavbě",new:"Nová poznámka",choose:"Vyberte stavbu",optional:"Stavba (volitelné)",required:"Stavba",title:"Název",body:"Text poznámky",photo:"Přidat fotografie",audio:"Hlasová poznámka",record:"Nahrát hlas",stop:"Zastavit nahrávání",recording:"Nahrávání…",uploadAudio:"Nebo vybrat zvukový soubor",remind:"Připomenout na telefonu",date:"Datum",time:"Čas",defaultTime:"Výchozí čas 07:00, lze změnit.",save:"Uložit poznámku",saving:"Ukládání…",edit:"Upravit",remove:"Smazat",cancel:"Zrušit",empty:"Zatím žádné poznámky.",notified:"Připomínka",due:"Připomínka vypršela",ack:"Přečteno",done:"Hotovo",reopen:"Znovu otevřít",created:"Vytvořeno",attachments:"Přílohy",photoCount:"fotografie",error:"Poznámky nelze načíst.",permission:"Zapněte oznámení Solstone pro připomínky.",audioUnavailable:"Mikrofon není dostupný. Vyberte zvukový soubor.",deleteConfirm:"Smazat tuto poznámku?",uploadFailed:"Poznámka byla uložena, ale příloha se nepodařila.",today:"Dnes"},
 uz:{mine:"Shaxsiy eslatmalar",site:"Obyekt eslatmalari",new:"Yangi eslatma",choose:"Obyektni tanlang",optional:"Obyekt (ixtiyoriy)",required:"Obyekt",title:"Sarlavha",body:"Eslatma matni",photo:"Rasmlar qo‘shish",audio:"Ovozli eslatma",record:"Ovoz yozish",stop:"Yozishni to‘xtatish",recording:"Yozilmoqda…",uploadAudio:"Yoki audio fayl tanlang",remind:"Telefonda eslatish",date:"Sana",time:"Vaqt",defaultTime:"Standart 07:00, o‘zgartirish mumkin.",save:"Eslatmani saqlash",saving:"Saqlanmoqda…",edit:"Tahrirlash",remove:"O‘chirish",cancel:"Bekor qilish",empty:"Hozircha eslatma yo‘q.",notified:"Eslatma",due:"Eslatma vaqti keldi",ack:"O‘qildi",done:"Bajarildi",reopen:"Qayta ochish",created:"Yaratildi",attachments:"Ilovalar",photoCount:"rasmlar",error:"Eslatmalarni yuklab bo‘lmadi.",permission:"Telefon eslatmalari uchun Solstone bildirishnomalarini yoqing.",audioUnavailable:"Mikrofon mavjud emas. Audio fayl tanlang.",deleteConfirm:"Eslatmani o‘chirasizmi?",uploadFailed:"Eslatma saqlandi, lekin ilova yuklanmadi.",today:"Bugun"}
};
const extraLanguage:Record<string,{all:string;send:string;broadcastHint:string;chooseAudio:string;noAudio:string;selectedAudio:string;clearAudio:string;unread:string;markRead:string;adminOnly:string;confirmSend:string;sent:string}> = {
 ba:{all:"Napomene za sve",send:"Pošalji svim radnicima",broadcastHint:"Ovu napomenu vidjet će svi aktivni radnici. Tekst će se automatski prevesti na njihov jezik.",chooseAudio:"Odaberi glasovnu datoteku",noAudio:"Nijedna datoteka nije odabrana",selectedAudio:"Odabrano",clearAudio:"Ukloni snimak",unread:"Novo",markRead:"Označi kao pročitano",adminOnly:"Ovu napomenu može poslati samo administrator.",confirmSend:"Poslati napomenu svim aktivnim radnicima? Nakon slanja nije moguće uređivati tekst.",sent:"Napomena je objavljena svim radnicima. Push stiže na uređaje s uključenim obavijestima."},
 de:{all:"Mitteilungen an alle",send:"An alle Mitarbeiter senden",broadcastHint:"Alle aktiven Mitarbeiter sehen diese Mitteilung. Der Text wird in ihre Sprache übersetzt.",chooseAudio:"Audiodatei auswählen",noAudio:"Keine Datei ausgewählt",selectedAudio:"Ausgewählt",clearAudio:"Aufnahme entfernen",unread:"Neu",markRead:"Als gelesen markieren",adminOnly:"Nur Administratoren können an alle senden.",confirmSend:"Mitteilung an alle aktiven Mitarbeiter senden? Der Text kann anschließend nicht mehr bearbeitet werden.",sent:"Mitteilung an alle veröffentlicht. Push erhalten Geräte mit aktivierten Benachrichtigungen."},
 en:{all:"Notes to everyone",send:"Send to all employees",broadcastHint:"All active employees will see this note, translated into their selected language.",chooseAudio:"Choose audio file",noAudio:"No file selected",selectedAudio:"Selected",clearAudio:"Remove recording",unread:"New",markRead:"Mark as read",adminOnly:"Only administrators can send to everyone.",confirmSend:"Send this note to all active employees? Text cannot be edited after sending.",sent:"Note published for everyone. Push reaches devices with notifications enabled."},
 cz:{all:"Zprávy všem",send:"Odeslat všem pracovníkům",broadcastHint:"Zprávu uvidí všichni aktivní pracovníci v jejich zvoleném jazyce.",chooseAudio:"Vybrat zvukový soubor",noAudio:"Není vybrán soubor",selectedAudio:"Vybráno",clearAudio:"Odebrat nahrávku",unread:"Nové",markRead:"Označit jako přečtené",adminOnly:"Všem může posílat pouze administrátor.",confirmSend:"Odeslat zprávu všem aktivním pracovníkům? Text již nebude možné upravit.",sent:"Zpráva zveřejněna všem pracovníkům. Push dorazí na zařízení s povolenými oznámeními."},
 uz:{all:"Barchaga eslatmalar",send:"Barcha xodimlarga yuborish",broadcastHint:"Barcha faol xodimlar xabarni tanlagan tilida ko‘radi.",chooseAudio:"Audio faylni tanlash",noAudio:"Fayl tanlanmagan",selectedAudio:"Tanlandi",clearAudio:"Yozuvni olib tashlash",unread:"Yangi",markRead:"O‘qilgan deb belgilash",adminOnly:"Faqat administrator barchaga yubora oladi.",confirmSend:"Barcha faol xodimlarga yuborilsinmi? Matnni keyin tahrirlab bo‘lmaydi.",sent:"Xabar barcha xodimlar uchun e'lon qilindi. Bildirishnoma yoqilgan telefonlarga push yuboriladi."}
};
const field:CSSProperties={width:"100%",boxSizing:"border-box",minHeight:45,padding:"11px 12px",fontSize:16,borderRadius:9,background:"#101827",color:"#f8fafc",border:"1px solid #475569"};
const button:CSSProperties={padding:"11px 15px",minHeight:44,borderRadius:9,border:"1px solid #475569",background:"#1e293b",color:"#fff",fontWeight:600,cursor:"pointer"};
function vapidBytes(value:string){
 const key=value.replace(/-/g,"+").replace(/_/g,"/");
 return Uint8Array.from(atob(key+"=".repeat((4-key.length%4)%4)),c=>c.charCodeAt(0));
}
function sameSubscriptionKey(subscription:PushSubscription,bytes:Uint8Array){
 const key=subscription.options?.applicationServerKey;
 if(!key)return false;
 const existing=new Uint8Array(key);
 return existing.length===bytes.length&&existing.every((byte,i)=>byte===bytes[i]);
}
function viennaToday(){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
function defaultReminderDate(){
 const time=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Vienna",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());
 return time>="07:00"?new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()+86400000)):viennaToday();
}
function localReminderTime(date:string|null){if(!date)return{date:"",time:"07:00"};
 const format=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Vienna",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
 const parts=Object.fromEntries(format.formatToParts(new Date(date)).map(p=>[p.type,p.value]));
 return{date:[parts.year,parts.month,parts.day].join("-"),time:[parts.hour,parts.minute].join(":")};
}
export default function NotesWorkspace({fixedSiteId,compact=false}:Props){
 const [lang,setLang]=useState("ba"),[scope,setScope]=useState<Scope>(fixedSiteId?"site":"private");
 const [sites,setSites]=useState<Site[]>([]),[siteId,setSiteId]=useState(fixedSiteId||"");
 const [isAdmin,setIsAdmin]=useState(false);
 const [notes,setNotes]=useState<Note[]>([]),[loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const [title,setTitle]=useState(""),[body,setBody]=useState(""),[remind,setRemind]=useState(false),[reminderDate,setReminderDate]=useState(defaultReminderDate()),[reminderTime,setReminderTime]=useState("07:00");
 const [photos,setPhotos]=useState<File[]>([]),[audio,setAudio]=useState<File|null>(null),[recording,setRecording]=useState(false);
 const [editId,setEditId]=useState<number|null>(null),[showForm,setShowForm]=useState(!compact);
 const [pushEnabled,setPushEnabled]=useState(false),[pushBusy,setPushBusy]=useState(false),[pushError,setPushError]=useState("");
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),chunks=useRef<Blob[]>([]);
 const t=dictionary[lang]||dictionary.ba;
 const xt=extraLanguage[lang]||extraLanguage.ba;
 const pushT=({ba:{enable:"Uključi obavijesti na telefonu",active:"Obavijesti su uključene",failed:"Obavijesti nije moguće uključiti. Na iPhoneu prvo dodaj Solstone na početni ekran.",permission:"Dopusti obavijesti kada telefon zatraži."},de:{enable:"Handy-Benachrichtigungen aktivieren",active:"Benachrichtigungen aktiviert",failed:"Benachrichtigungen nicht verfügbar. Auf dem iPhone Solstone zuerst zum Home-Bildschirm hinzufügen.",permission:"Benachrichtigungen am Gerät erlauben."},en:{enable:"Enable phone notifications",active:"Notifications enabled",failed:"Notifications unavailable. On iPhone, add Solstone to the Home Screen first.",permission:"Allow notifications when your phone asks."},cz:{enable:"Zapnout oznámení v telefonu",active:"Oznámení zapnuta",failed:"Oznámení nejsou dostupná. Na iPhonu nejprve přidejte Solstone na plochu.",permission:"Povolte oznámení v telefonu."},uz:{enable:"Telefon bildirishnomalarini yoqish",active:"Bildirishnomalar yoqilgan",failed:"Bildirishnoma mavjud emas. iPhone’da Solstone’ni bosh ekranga qo‘shing.",permission:"Telefon so‘raganda ruxsat bering."}} as Record<string,Record<string,string>>)[lang]||({enable:"Uključi obavijesti",active:"Uključeno",failed:"Obavijesti nisu dostupne",permission:"Dopusti obavijesti"});
 useEffect(()=>{const l=readAppLanguage("ba");setLang(dictionary[l]?l:"ba");},[]);
 useEffect(()=>{if(fixedSiteId)return;let active=true;
  (async()=>{
   try{
    if(!("serviceWorker" in navigator)||!("PushManager" in window))return;
    const reg=await navigator.serviceWorker.getRegistration("/");
    const subscription=await reg?.pushManager.getSubscription();
    if(!subscription)return;
    const response=await fetch("/api/notes/web-push?endpoint="+encodeURIComponent(subscription.endpoint),{credentials:"same-origin",cache:"no-store"});
    const result=await response.json();
    const matches=!!result.publicKey&&sameSubscriptionKey(subscription,vapidBytes(String(result.publicKey)));
    if(active)setPushEnabled(!!result.enabled&&matches);
   }catch{}
  })();
  return()=>{active=false};
 },[fixedSiteId]);
 async function activatePush(){
  if(pushBusy)return;
  setPushBusy(true);setPushError("");
  try{
   if(typeof Notification==="undefined"||!("serviceWorker" in navigator)||!("PushManager" in window))throw Error(pushT.failed);
   const grant=await Notification.requestPermission();
   if(grant!=="granted")throw Error(pushT.failed);
   const settings=await fetch("/api/notes/web-push",{credentials:"same-origin",cache:"no-store"});
   const config=await settings.json();
   if(!settings.ok||!config.supported||!config.publicKey)throw Error(pushT.failed);
   const worker=await navigator.serviceWorker.register("/solstone-notes-sw.js",{scope:"/"});
   const bytes=vapidBytes(String(config.publicKey));
   let subscription=await worker.pushManager.getSubscription();
   if(subscription&&!sameSubscriptionKey(subscription,bytes)){
    await subscription.unsubscribe();
    subscription=null;
   }
   if(!subscription)subscription=await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
   const registered=await fetch("/api/notes/web-push",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({endpoint:subscription.endpoint})});
   const res=await registered.json();if(!registered.ok)throw Error(res.error||pushT.failed);
   worker.active?.postMessage({type:"SOLSTONE_NOTES_LANGUAGE",language:lang});
   setPushEnabled(true);
  }catch(e){setPushError(e instanceof Error?e.message:pushT.failed);}
  finally{setPushBusy(false);}
 }
 useEffect(()=>{let active=true;fetch("/api/notes?scope=sites",{cache:"no-store",credentials:"same-origin"})
  .then(r=>r.json()).then(x=>{if(active){setSites(x.sites||[]);setIsAdmin(!!x.isAdmin)}}).catch(()=>{});
  if(new URLSearchParams(window.location.search).get("view")==="all"&&!fixedSiteId){
   setScope("all");setShowForm(false);
  }
  return()=>{active=false};
 },[fixedSiteId]);
 useEffect(()=>{
  if(!["ba","de","en","cz","uz"].includes(lang))return;
  void fetch("/api/notes/language",{method:"POST",credentials:"same-origin",
   headers:{"Content-Type":"application/json"},body:JSON.stringify({language:lang})}).catch(()=>{});
  if("serviceWorker" in navigator)void navigator.serviceWorker.getRegistration("/").then(reg=>
   reg?.active?.postMessage({type:"SOLSTONE_NOTES_LANGUAGE",language:lang})).catch(()=>{});
 },[lang]);
 const load=useCallback(async()=>{
  if(scope==="site"&&!siteId){setNotes([]);return;}
  setLoading(true);setError("");
  try{
   const url="/api/notes?scope="+scope+(scope==="site"?"&siteId="+encodeURIComponent(siteId):scope==="all"?"&lang="+encodeURIComponent(lang):"");
   const r=await fetch(url,{cache:"no-store",credentials:"same-origin"}),data=await r.json();
   if(!r.ok)throw Error(data.error||"Učitavanje nije uspjelo.");
   setNotes(data.notes||[]);
  }catch(e){setError(e instanceof Error?e.message:"Greška");setNotes([]);}
  finally{setLoading(false);}
 },[scope,siteId,lang]);
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{if(scope!=="site"&&scope!=="all")return;const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load();},45000);return()=>window.clearInterval(timer);},[scope,load]);
 useEffect(()=>()=>{try{recorder.current?.stop()}catch{}stream.current?.getTracks().forEach(x=>x.stop())},[]);
 function reset(){
  setEditId(null);setTitle("");setBody("");setRemind(false);setReminderDate(defaultReminderDate());setReminderTime("07:00");setPhotos([]);setAudio(null);setMessage("");setError("");
  if(!fixedSiteId&&scope==="private")setSiteId("");
 }
 async function startRecording(){
  setError("");
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){setError(t.audioUnavailable);return;}
  try{
   const mic=await navigator.mediaDevices.getUserMedia({audio:true});
   const mime=["audio/webm;codecs=opus","audio/mp4","audio/webm","audio/ogg"].find(x=>MediaRecorder.isTypeSupported(x));
   const rec=new MediaRecorder(mic,mime?{mimeType:mime}:undefined);
   const blobs:Blob[]=[];stream.current=mic;chunks.current=blobs;recorder.current=rec;
   rec.ondataavailable=e=>{if(e.data.size)blobs.push(e.data)};
   rec.onstop=()=>{
    mic.getTracks().forEach(track=>track.stop());
    const type=rec.mimeType.split(";")[0]||"audio/webm";
    const file=new File(blobs,"napomena-"+Date.now()+(type==="audio/mp4"?".m4a":".webm"),{type});
    if(file.size>0)setAudio(file);
    setRecording(false);
   };
   rec.start(500);setRecording(true);
  }catch{setError(t.audioUnavailable);}
 }
 function stopRecording(){if(recorder.current?.state==="recording")recorder.current.stop();}
 async function normalizePhoto(file:File):Promise<File>{
  if(/\.hei[cf]$/i.test(file.name)||/^image\/hei[cf]/i.test(file.type)){
   const {heicTo}=await import("heic-to");
   const blob=await heicTo({blob:file,type:"image/jpeg",quality:0.87});
   return new File([blob],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg"});
  }
  return file;
 }
 async function uploadMedia(id:number,file:File){
  const type=file.type.split(";")[0].toLowerCase();
  const start=await fetch("/api/notes/media",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({action:"start",noteId:id,contentType:type})});
  const data=await start.json();if(!start.ok)throw Error(data.error||t.uploadFailed);
  const uploaded=await supabase.storage.from("solstone-user-notes").uploadToSignedUrl(data.path,data.token,file,{contentType:data.contentType});
  if(uploaded.error)throw uploaded.error;
  const finish=await fetch("/api/notes/media",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({action:"confirm",noteId:id,path:data.path})});
  const result=await finish.json();if(!finish.ok)throw Error(result.error||t.uploadFailed);
 }
 async function save(e:FormEvent){
  e.preventDefault();if(busy)return;
  if(scope==="site"&&!siteId){setError(t.choose);return;}
  if(!title.trim()&&!body.trim()&&!photos.length&&!audio){setError(t.body);return;}
  if(scope==="all"){
   if(!isAdmin){setError(xt.adminOnly);return;}
   if(!body.trim()){setError(t.body);return;}
   if(!window.confirm(xt.confirmSend))return;
  }
  setBusy(true);setError("");setMessage("");
  try{
   const json={scope,siteId:siteId||null,title,body,remind,reminderDate,reminderTime,hasMedia:photos.length>0||!!audio};
   const url="/api/notes",editing=editId!==null;
   const response=await fetch(url,{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(editing?{...json,id:editId,action:"edit"}:json)});
   const result=await response.json();if(!response.ok)throw Error(result.error||"Spremanje nije uspjelo.");
   const id=Number(result.note.id);
   try{
    for(const photo of photos.slice(0,5))await uploadMedia(id,await normalizePhoto(photo));
    if(audio)await uploadMedia(id,audio);
   }catch(uploadError){
    setEditId(id);setError((uploadError instanceof Error?uploadError.message:"")+". "+t.uploadFailed);
    await load();return;
   }
   reset();setShowForm(false);setMessage(scope==="all"?xt.sent:t.save+" ✓");await load();
  }catch(e){setError(e instanceof Error?e.message:"Greška");}
  finally{setBusy(false);}
 }
 function edit(note:Note){
  setEditId(note.id);setScope(note.scope);setSiteId(note.baustelle_id?String(note.baustelle_id):fixedSiteId||"");
  setTitle(note.title);setBody(note.body);setRemind(!!note.remind_at);
  const local=localReminderTime(note.remind_at);setReminderDate(local.date||defaultReminderDate());setReminderTime(local.time);
  setPhotos([]);setAudio(null);setShowForm(true);setError("");setMessage("");
 }
 async function change(id:number,action:"ack"|"complete",done=true){
  try{
   const r=await fetch("/api/notes",{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,action,done})});
   const result=await r.json();if(!r.ok)throw Error(result.error||"Greška");await load();
  }catch(e){setError(e instanceof Error?e.message:"Greška");}
 }
 async function remove(id:number){
  if(!window.confirm(t.deleteConfirm))return;
  try{
   const r=await fetch("/api/notes?id="+id,{method:"DELETE",credentials:"same-origin"});
   const result=await r.json();if(!r.ok)throw Error(result.error||"Greška");await load();
  }catch(e){setError(e instanceof Error?e.message:"Greška");}
 }
 return <div style={{color:"#f1f5f9",maxWidth:1000,margin:"0 auto"}}>
  {!fixedSiteId&&<>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,170px),1fr))",gap:8,margin:"0 0 12px"}}>
   {(["private","site","all"] as const).map(s=><button type="button" key={s} onClick={()=>{setScope(s);setSiteId("");reset();setShowForm(s!=="all"||isAdmin)}} style={{...button,background:scope===s?"#1d4ed8":"#1e293b",borderColor:scope===s?"#60a5fa":"#475569",fontSize:14}}>
    {s==="private"?t.mine:s==="site"?t.site:xt.all}
   </button>)}
  </div>
  <div style={{padding:"10px 12px",marginBottom:15,border:"1px solid #334155",background:"#101827",borderRadius:10}}>
   {pushEnabled?<span style={{color:"#86efac",fontSize:13}}>✓ {pushT.active}</span>:
    <button type="button" onClick={()=>void activatePush()} disabled={pushBusy} style={{...button,width:"100%",background:"#075985"}}>
     🔔 {pushBusy?"…":pushT.enable}
    </button>}
   {pushError&&<p role="alert" style={{color:"#fca5a5",fontSize:13}}>{pushError}</p>}
  </div>
  </>}
  {scope==="site"&&!fixedSiteId&&<label style={{display:"block",fontSize:13,marginBottom:15}}>{t.required}<select style={{...field,marginTop:5}} value={siteId} onChange={e=>{setSiteId(e.target.value);setShowForm(true)}}><option value="">{t.choose}</option>{sites.map(s=><option key={s.id} value={s.id}>{s.naziv}</option>)}</select></label>}
  {compact&&<button type="button" style={{...button,background:"#166534",marginBottom:12}} onClick={()=>{setShowForm(x=>!x);if(editId)reset()}}>{showForm?t.cancel:"＋ "+t.new}</button>}
  {showForm&&(scope!=="all"||isAdmin)&&<form onSubmit={e=>void save(e)} style={{background:"#101827",padding:"clamp(12px,3vw,20px)",border:"1px solid #334155",borderRadius:14,display:"grid",gap:12,marginBottom:16}}>
   <h2 style={{fontSize:19,margin:0,color:"#93c5fd"}}>{editId?t.edit:scope==="all"?xt.send:t.new}</h2>
   {scope==="all"&&<p style={{margin:0,color:"#fcd34d",fontSize:13,lineHeight:1.55}}>{xt.broadcastHint}</p>}
   {scope==="private"&&<label style={{fontSize:13}}>{t.optional}<select value={siteId} onChange={e=>setSiteId(e.target.value)} style={{...field,marginTop:5}}><option value="">—</option>{sites.map(s=><option key={s.id} value={s.id}>{s.naziv}</option>)}</select></label>}
   <input style={field} value={title} onChange={e=>setTitle(e.target.value)} placeholder={t.title} maxLength={scope==="all"?120:180}/>
   <textarea style={{...field,minHeight:110,resize:"vertical"}} value={body} onChange={e=>setBody(e.target.value)} placeholder={t.body} maxLength={scope==="all"?1800:10000}/>
   {scope!=="all"&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,190px),1fr))",gap:10}}>
    <label style={{...button,display:"block",fontWeight:500}}>
     <span>📷 {t.photo} ({photos.length}/5)</span>
     <input type="file" accept="image/*,.heic,.heif" multiple onChange={e=>{const files=Array.from(e.target.files||[]);setPhotos(prev=>[...prev,...files].slice(0,5));e.currentTarget.value=""}} style={{width:"100%",marginTop:7,fontSize:12}}/>
    </label>
    <div style={{...button,display:"grid",gap:7,background:"#172036"}}>
     <span>🎤 {t.audio}</span>
     <button type="button" onClick={()=>void (recording?stopRecording():startRecording())} style={{...button,background:recording?"#991b1b":"#1d4ed8"}}>{recording?t.stop:t.record}</button>
     {recording&&<small style={{color:"#fca5a5"}}>{t.recording}</small>}
     <label style={{display:"grid",alignItems:"center",gap:5,padding:"13px 12px",background:"#1e3a8a",border:"1px solid #60a5fa",borderRadius:10,cursor:"pointer",minHeight:54,color:"#fff"}}>
      <strong style={{fontSize:14}}>🎵 {xt.chooseAudio}</strong>
      <span style={{fontSize:12,color:audio?"#bbf7d0":"#dbeafe",overflowWrap:"anywhere"}}>{audio?"✓ "+xt.selectedAudio+": "+audio.name:xt.noAudio}</span>
      <input type="file" accept="audio/*,.m4a,.mp3,.ogg,.wav,.webm" onChange={e=>{setAudio(e.target.files?.[0]||null);e.currentTarget.value=""}} style={{position:"absolute",width:1,height:1,overflow:"hidden",opacity:0,pointerEvents:"none"}}/>
     </label>
     {audio&&<button type="button" onClick={()=>setAudio(null)} style={{...button,background:"#334155",fontSize:13}}>✕ {xt.clearAudio}</button>}
    </div>
   </div>}
   {scope==="private"&&<div style={{background:"#0b1220",borderRadius:10,padding:12}}>
    <label style={{display:"flex",gap:10,alignItems:"center",fontWeight:600,fontSize:14}}><input type="checkbox" checked={remind} onChange={e=>setRemind(e.target.checked)} style={{width:20,height:20}}/>🔔 {t.remind}</label>
    {remind&&<><div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10,marginTop:12}}><label style={{fontSize:13}}>{t.date}<input type="date" min={viennaToday()} required value={reminderDate} onChange={e=>setReminderDate(e.target.value)} style={{...field,marginTop:4,fontSize:14,padding:"10px 6px"}}/></label><label style={{fontSize:13}}>{t.time}<input type="time" required value={reminderTime} onChange={e=>setReminderTime(e.target.value)} style={{...field,marginTop:4,fontSize:14,padding:"10px 6px"}}/></label></div>
     <small style={{display:"block",color:"#94a3b8",margin:"8px 0"}}>{t.defaultTime} {pushT.permission}</small>
     {pushEnabled?<p style={{color:"#86efac",margin:"8px 0",fontSize:13}}>✓ {pushT.active}</p>:
       <button type="button" disabled={pushBusy} onClick={()=>void activatePush()} style={{...button,background:"#1d4ed8",width:"100%",marginTop:5}}>{pushBusy?"…":pushT.enable}</button>}
     {pushError&&<p role="alert" style={{color:"#fca5a5",fontSize:13}}>{pushError}</p>}
    </>}
   </div>}
   {error&&<p role="alert" style={{margin:0,color:"#fca5a5"}}>{error}</p>}
   <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
    <button type="submit" disabled={busy||recording} style={{...button,background:"#15803d",borderColor:"#22c55e",flex:"1 1 190px"}}>{busy?t.saving:scope==="all"?xt.send:t.save}</button>
    {editId!==null&&<button type="button" onClick={()=>{reset();setShowForm(false)}} style={button}>{t.cancel}</button>}
   </div>
  </form>}
  {message&&<p role="status" style={{color:"#86efac"}}>{message}</p>}
  {error&&!showForm&&<p role="alert" style={{color:"#fca5a5"}}>{error}</p>}
  {loading&&<p style={{color:"#94a3b8"}}>…</p>}
  {!loading&&notes.length===0&&<p style={{color:"#94a3b8"}}>{t.empty}</p>}
  <div style={{display:"grid",gap:10}}>{notes.map(note=>{
   const due=note.scope==="private"&&note.remind_at&&!note.acknowledged_at&&new Date(note.remind_at).getTime()<=Date.now();
   return <article key={note.id} style={{padding:"14px",borderRadius:12,border:"1px solid "+(due?"#f59e0b":"#334155"),background:"#101827"}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",alignItems:"center"}}>
     <strong style={{overflowWrap:"anywhere"}}>{note.title||t.new}</strong>
     {scope==="all"&&!note.read_at&&<span style={{color:"#fbbf24",background:"#713f12",borderRadius:7,padding:"4px 8px",fontSize:12}}>● {xt.unread}</span>}
     {note.completed_at&&<span style={{color:"#86efac"}}>✓ {t.done}</span>}
     {due&&<span style={{color:"#fbbf24"}}>🔔 {t.due}</span>}
    </div>
    <small style={{display:"block",color:"#94a3b8",margin:"5px 0 8px"}}>{t.created}: {new Date(note.created_at).toLocaleString(lang==="de"?"de-AT":"en-GB")} {scope==="site"&&note.author?" · "+note.author:""}
    {note.baustelle_id&&scope==="private"?" · "+(sites.find(s=>s.id===note.baustelle_id)?.naziv||"Baustelle"):""}</small>
    {note.body&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",lineHeight:1.55,margin:"8px 0"}}>{note.body}</p>}
    {note.images?.length>0&&<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,110px),1fr))",gap:7,marginTop:8}}>
     {note.images.map((image,i)=><a key={i} href={image} target="_blank" rel="noopener noreferrer"><img src={image} alt={t.photo} loading="lazy" style={{width:"100%",height:110,objectFit:"cover",borderRadius:8,border:"1px solid #475569"}}/></a>)}
    </div>}
    {note.audioUrl&&<audio controls src={note.audioUrl} style={{width:"100%",marginTop:10,maxWidth:500}}/>}
    {note.remind_at&&<p style={{color:"#93c5fd",fontSize:13,margin:"8px 0"}}>🔔 {t.notified}: {new Date(note.remind_at).toLocaleString(lang==="de"?"de-AT":"de-AT",{timeZone:"Europe/Vienna",dateStyle:"medium",timeStyle:"short"})}</p>}
    <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:12}}>
     {due&&<button type="button" onClick={()=>void change(note.id,"ack")} style={{...button,background:"#92400e"}}>{t.ack}</button>}
     {scope==="site"&&<button type="button" onClick={()=>void change(note.id,"complete",!note.completed_at)} style={{...button,background:"#166534"}}>{note.completed_at?t.reopen:t.done}</button>}
     {scope==="all"&&!note.read_at&&<button type="button" onClick={()=>void change(note.id,"ack")} style={{...button,background:"#166534"}}>✓ {xt.markRead}</button>}
     {note.mine&&<>
      {scope!=="all"&&<button type="button" onClick={()=>edit(note)} style={button}>{t.edit}</button>}
      <button type="button" onClick={()=>void remove(note.id)} style={{...button,background:"#7f1d1d",borderColor:"#991b1b"}}>{t.remove}</button>
     </>}
    </div>
   </article>;
  })}</div>
 </div>;
}
