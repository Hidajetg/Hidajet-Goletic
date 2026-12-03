"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import {nativePushBridge,nativePushOptedIn,syncNativePush,clearNativePushBinding,disableNativePush} from "../lib/native-push-client";
import {readAppLanguage} from "../lib/language";
const labels={
de:{on:"Benachrichtigungen aktivieren",off:"Benachrichtigungen deaktivieren",ready:"Benachrichtigungen aktiv",error:"Aktivierung fehlgeschlagen. Prüfe Android-Berechtigungen und Anmeldung.",config:"Diese App-Version benötigt ein Update für Push.",test:"Ton testen"},
ba:{on:"Uključi obavijesti",off:"Isključi obavijesti",ready:"Obavijesti aktivne",error:"Aktivacija nije uspjela. Provjeri Android dozvole i prijavu.",config:"Ova verzija aplikacije zahtijeva nadogradnju za push.",test:"Testiraj zvuk"},
uz:{on:"Xabarlarni yoqish",off:"Xabarlarni o‘chirish",ready:"Xabarlar faol",error:"Xabarlar yoqilmadi. Ruxsatlar va kirishni tekshiring.",config:"Push uchun ilovani yangilang.",test:"Ovozni sinash"},
cz:{on:"Zapnout oznámení",off:"Vypnout oznámení",ready:"Oznámení aktivní",error:"Aktivace se nezdařila. Zkontrolujte oprávnění a přihlášení.",config:"Pro push je nutná aktualizace aplikace.",test:"Vyzkoušet zvuk"},
en:{on:"Enable notifications",off:"Disable notifications",ready:"Notifications enabled",error:"Activation failed. Check Android permissions and sign-in.",config:"This app version needs an update for push.",test:"Test sound"}
};
const consentKey="solstone_notification_consent_v1";
const intro={
de:{title:"Solstone-Benachrichtigungen",body:"Möchtest du Töne und Benachrichtigungen für Arbeitsinfo und Nachrichten aktivieren?",later:"Später",pending:"Ton aktiviert. Push ist noch nicht aktiv.",web:"Ton in der geöffneten App aktiviert. Push ist auf diesem Gerät noch nicht eingerichtet."},
ba:{title:"Solstone obavijesti",body:"Želiš li uključiti zvuk i obavijesti za Arbeitsinfo i poruke?",later:"Kasnije",pending:"Zvuk uključen. Push još nije aktivan.",web:"Zvuk u otvorenoj aplikaciji je uključen. Push još nije podešen na ovom uređaju."},
uz:{title:"Solstone xabarlari",body:"Ish ma’lumotlari va xabarlar uchun ovoz va bildirishnomalarni yoqasizmi?",later:"Keyinroq",pending:"Ovoz yoqildi. Push hali faol emas.",web:"Ilova ochiq bo‘lganda ovoz yoqildi. Bu qurilmada push hali sozlanmagan."},
cz:{title:"Oznámení Solstone",body:"Chcete zapnout zvuk a oznámení pro pracovní informace a zprávy?",later:"Později",pending:"Zvuk je zapnutý. Push zatím není aktivní.",web:"Zvuk v otevřené aplikaci je zapnutý. Push zatím není nastaven."},
en:{title:"Solstone notifications",body:"Enable sounds and notifications for work information and messages?",later:"Later",pending:"Sound enabled. Push is not active yet.",web:"Sound is enabled in the open app. Push is not set up on this device yet."}
};
export default function NativePushSync(){
  const path=usePathname();
  const loggedOut=!path||path==="/"||path.startsWith("/login");
  const [available,setAvailable]=useState(false),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const [showConsent,setShowConsent]=useState(false),[accepted,setAccepted]=useState(false),[checked,setChecked]=useState(false);
  const [accountConsentKey,setAccountConsentKey]=useState("");
  const [lang,setLang]=useState<keyof typeof labels>("de");
  const t=labels[lang],p=intro[lang];
  useEffect(()=>{
    if(loggedOut){void clearNativePushBinding().catch(()=>{});setEnabled(false);setShowConsent(false);setChecked(false);setAccountConsentKey("");sessionStorage.removeItem(consentKey);return;}
    let active=true;
    if(path==="/dashboard"){
      setChecked(false);
      setLang(readAppLanguage());
      void (async()=>{
        try{
          const response=await fetch("/api/auth/login",{credentials:"include",cache:"no-store"});
          if(!response.ok||!active)return;
          const data=await response.json();
          const id=String(data.user?.id??"");
          if(!active||!/^\d+$/.test(id))return;
          const key=consentKey+":"+id;
          setAccountConsentKey(key);
          const saved=localStorage.getItem(key)==="true";
          setAccepted(saved);setShowConsent(!saved&&sessionStorage.getItem(consentKey)!==id);
          setChecked(true);
        }catch{}
      })();
    }
    const refresh=async()=>{
      if(document.visibilityState!=="visible")return;
      const native=nativePushBridge();
      if(!native){if(active){setAvailable(false);setEnabled(false);}return;}
      if(active)setAvailable(true);
      if(nativePushOptedIn()) {
        try{await syncNativePush();if(active)setEnabled(true);}
        catch{if(active)setEnabled(false);}
      }else if(active)setEnabled(false);
    };
    void refresh();
    document.addEventListener("visibilitychange",refresh);
    const interval=setInterval(refresh,5*60*1000);
    return()=>{active=false;document.removeEventListener("visibilitychange",refresh);clearInterval(interval);};
  },[loggedOut,path]);
  const toggle=async()=>{
    if(busy)return;
    setBusy(true);setError("");
    try{
      if(enabled){await disableNativePush();setEnabled(false);}
      else{await syncNativePush(true);setEnabled(true);}
    }catch(e){setError(e instanceof Error?e.message:t.error);setEnabled(false);}
    finally{setBusy(false);}
  };
  const accept=()=>{
    if(!accountConsentKey)return;
    localStorage.setItem(accountConsentKey,"true");
    localStorage.setItem("solstone_chat_sound","true");
    sessionStorage.removeItem(consentKey);
    setAccepted(true);setShowConsent(false);
    const audio=new Audio("/sounds/notification.mp3");
    void audio.play().catch(()=>{});
    if(nativePushBridge()&&!enabled)void toggle();
  };
  const later=()=>{sessionStorage.setItem(consentKey,accountConsentKey.slice(consentKey.length+1));setShowConsent(false);};
  if(loggedOut||path!=="/dashboard"||!checked)return null;
  return <>
    {showConsent&&<div role="dialog" aria-label={p.title} style={{position:"fixed",zIndex:10000,left:"50%",top:"22%",transform:"translateX(-50%)",width:"calc(100% - 32px)",maxWidth:360,background:"#1c2938",color:"#fff",border:"1px solid #64748b",borderRadius:14,padding:18,boxShadow:"0 8px 30px #0008"}}>
      <strong>🔔 {p.title}</strong><p style={{margin:"10px 0 16px",fontSize:15}}>{p.body}</p>
      <div style={{display:"flex",justifyContent:"flex-end",gap:10}}>
        <button type="button" onClick={later} style={{padding:"8px 12px",borderRadius:8,border:"1px solid #64748b"}}>{p.later}</button>
        <button type="button" onClick={accept} style={{padding:"8px 20px",borderRadius:8,background:"#ea7b24",color:"#111",fontWeight:700}}>OK</button>
      </div>
    </div>}
    {accepted&&available&&!enabled&&<div style={{margin:"8px auto",padding:"8px 12px",maxWidth:720,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
      <small role="status">{error||p.pending}</small>
      <button type="button" disabled={busy} onClick={()=>void toggle()} style={{border:"1px solid #888",padding:"6px 10px",borderRadius:8}}>{busy?"…":t.on}</button>
    </div>}
    {accepted&&!available&&<small style={{margin:"6px auto",padding:"0 12px"}}>{p.web}</small>}
  </>;
}
