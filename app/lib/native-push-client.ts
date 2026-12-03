"use client";
import {readAppLanguage} from "./language";
const pushErrors={"PUSH_LOGIN_REQUIRED":["Bitte erneut mit deiner persönlichen PIN anmelden.","Prijavi se ponovo ličnim PIN-om.","Shaxsiy PIN bilan qayta kiring.","Přihlaste se znovu osobním PINem.","Sign in again with your personal PIN."],"PUSH_SERVER_UNAVAILABLE":["Push-Server nicht erreichbar.","Server obavijesti nije dostupan.","Xabarlar serveri ishlamayapti.","Server oznámení není dostupný.","Push server unavailable."],"PUSH_SERVER_NOT_CONFIGURED":["Push-Server noch nicht konfiguriert.","Server za push još nije konfiguriran.","Push serveri hali sozlanmagan.","Push server zatím není nastaven.","Push server is not configured."],"PUSH_DEVICE_PERMISSION_OR_TOKEN":["Android-Berechtigung oder Geräte-Registrierung fehlt.","Nedostaje Android dozvola ili registracija uređaja.","Android ruxsati yoki qurilma ro‘yxati yo‘q.","Chybí oprávnění nebo registrace zařízení.","Android permission or device registration is missing."],"PUSH_REGISTRATION_FAILED":["Geräte-Registrierung fehlgeschlagen.","Registracija uređaja nije uspjela.","Qurilmani ro‘yxatga olish muvaffaqiyatsiz.","Registrace zařízení se nezdařila.","Device registration failed."]};
function pushError(code:keyof typeof pushErrors){const i=["de","ba","uz","cz","en"].indexOf(readAppLanguage());return new Error(pushErrors[code][Math.max(i,0)]);}

type NativePush = {
  status():Promise<{enabled:boolean;configured:boolean}>;
  registration(options:{prompt:boolean}):Promise<{token?:string}>;
  bind(options:{binding:string;expiresAt:string;token:string}):Promise<void>;
  clear():Promise<void>;
};
const optIn="solstone_native_push_enabled";
export function nativePushBridge():NativePush|null {
  if(typeof window==="undefined") return null;
  let host: Window=window;
  try { if(window.parent!==window && window.parent.location.origin===window.location.origin) host=window.parent; } catch {}
  const c=(host as Window & {Capacitor?:{getPlatform?:()=>string;isPluginAvailable?:(name:string)=>boolean;Plugins?:{SolstonePush?:NativePush}}}).Capacitor;
  return c?.getPlatform?.()==="android" && c.isPluginAvailable?.("SolstonePush") ? c.Plugins?.SolstonePush??null : null;
}
let pending:Promise<void>|null=null;
let epoch=0;
export function nativePushOptedIn(){return localStorage.getItem(optIn)==="true";}
export function syncNativePush(prompt=false):Promise<void>{
  if(pending) return prompt ? pending.catch(()=>{}).then(()=>syncNativePush(true)) : pending;
  const runEpoch=epoch;
  pending=(async()=>{
    const native=nativePushBridge();
    if(!native) throw Error("Android push nije dostupan.");
    if(!prompt&&!nativePushOptedIn()) return;
    const ready=await fetch("/api/team-chat/native-push",{cache:"no-store",credentials:"include"});
    if(ready.status===401){await native.clear();throw pushError("PUSH_LOGIN_REQUIRED");}
    if(!ready.ok) throw pushError("PUSH_SERVER_UNAVAILABLE");
    if(!(await ready.json()).configured) throw pushError("PUSH_SERVER_NOT_CONFIGURED");
    const {token}=await native.registration({prompt}).catch(()=>{throw pushError("PUSH_DEVICE_PERMISSION_OR_TOKEN");});
    if(!token) throw pushError("PUSH_DEVICE_PERMISSION_OR_TOKEN");
    const response=await fetch("/api/team-chat/native-push",{
      method:"POST",headers:{"Content-Type":"application/json"},credentials:"include",body:JSON.stringify({token}),
    });
    if(response.status===401) throw pushError("PUSH_LOGIN_REQUIRED");
    if(!response.ok) throw pushError("PUSH_REGISTRATION_FAILED");
    const data=await response.json();
    if(epoch!==runEpoch || location.pathname.startsWith("/login")) {
      await native.clear(); throw pushError("PUSH_LOGIN_REQUIRED");
    }
    await native.bind({binding:data.binding,expiresAt:String(data.expiresAt),token}).catch(()=>{throw pushError("PUSH_REGISTRATION_FAILED");});
    localStorage.setItem(optIn,"true");
  })().finally(()=>{pending=null;});
  return pending;
}
export async function clearNativePushBinding(){
  epoch++;
  await nativePushBridge()?.clear();
}
export async function disableNativePush(){
  localStorage.setItem(optIn,"false");
  epoch++;
  const native=nativePushBridge();
  if(!native) return;
  const token=await native.registration({prompt:false}).then(r=>r.token).catch(()=>undefined);
  await native.clear();
  if(token) await fetch("/api/team-chat/native-push",{
    method:"DELETE",headers:{"Content-Type":"application/json"},credentials:"include",body:JSON.stringify({token}),
  }).catch(()=>{});
}
