import {supabaseAdmin as db} from "./supabase-admin";
import {notifyNativeWorkers} from "./native-push";
import {notifyNoteWebPush} from "./note-web-push";
import type {AppLanguage} from "./language";
import type {NoteTranslations} from "./note-translations";

const languages=new Set(["ba","de","en","cz","uz"]);

/** A broadcast is stored once; delivery is limited to active users who
 * registered push on a device. Everyone else can read it inside the app. */
export async function dispatchAdminNote(
 translations:NoteTranslations,senderId:string
):Promise<{eligible:number;pushDevices:number}>{
 const {data:workers,error}=await db.from("workers")
  .select("id,active,role,notes_language").eq("active",true).limit(500);
 if(error)throw error;
 const receivers=(workers||[]).filter(w=>String(w.id)!==senderId&&
  ["admin","worker"].includes(String(w.role).toLowerCase()));
 let pushDevices=0;
 const results=await Promise.allSettled(receivers.map(async worker=>{
  const raw=String(worker.notes_language||"de");
  const lang=(languages.has(raw)?raw:"de") as AppLanguage;
  const localized=translations[lang];
  const [android,web]=await Promise.all([
   notifyNativeWorkers([String(worker.id)],"reminder","notes",{
    title:localized.title,body:localized.body||localized.title,route:"/private-notes?view=all"
   }),
   notifyNoteWebPush(String(worker.id))
  ]);
  return android+web;
 }));
 for(const result of results)if(result.status==="fulfilled")pushDevices+=result.value;
 return {eligible:receivers.length,pushDevices};
}
