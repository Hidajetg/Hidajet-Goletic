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
export default function NativePushSync(){
  const path=usePathname();
  const loggedOut=!path||path==="/"||path.startsWith("/login");
  const [available,setAvailable]=useState(false),[configured,setConfigured]=useState(false),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const [lang,setLang]=useState<keyof typeof labels>("de");
  const t=labels[lang];
  useEffect(()=>{
    if(loggedOut){void clearNativePushBinding().catch(()=>{});setEnabled(false);return;}
    let active=true;
    const refresh=async()=>{
      if(document.visibilityState!=="visible")return;
      setLang(readAppLanguage());
      const native=nativePushBridge();
      if(!native){if(active)setAvailable(false);return;}
      if(active)setAvailable(true);
      try{
        if(nativePushOptedIn())await syncNativePush();
        const status=await native.status();
        if(active){setConfigured(status.configured);setEnabled(status.enabled);}
      }catch{const status=await native.status().catch(()=>null);if(active&&status){setConfigured(status.configured);setEnabled(status.enabled);}}
    };
    void refresh();
    document.addEventListener("visibilitychange",refresh);
    const interval=setInterval(refresh,5*60*1000);
    return()=>{active=false;document.removeEventListener("visibilitychange",refresh);clearInterval(interval);};
  },[loggedOut,path]);
  const toggle=async()=>{
    setBusy(true);setError("");
    try{
      if(enabled){await disableNativePush();setEnabled(false);}
      else{await syncNativePush(true);setEnabled(true);}
    }catch(e){setError(e instanceof Error?e.message:t.error);setEnabled(false);}
    finally{setBusy(false);}
  };
  if(loggedOut||path!=="/dashboard")return null;
  return <div style={{margin:"8px auto",padding:"8px 12px",maxWidth:720,display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
    {available&&<button type="button" disabled={busy||!configured} aria-pressed={enabled} onClick={()=>void toggle()} style={{border:"1px solid #888",padding:"6px 10px",borderRadius:8}}>{busy?"…":!configured?t.config:enabled?"🔔 "+t.off:"🔔 "+t.on}</button>}
    {available&&enabled&&<small>{t.ready}</small>}
    {error&&<small role="alert">{error}</small>}
    <button type="button" style={{border:"1px solid #888",padding:"6px 10px",borderRadius:8}} onClick={()=>{const a=new Audio("/sounds/notification.mp3");void a.play().catch(()=>setError(t.error));}}>♪ {t.test}</button>
  </div>;
}
