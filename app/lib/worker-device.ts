import "server-only";
import {createHash,randomBytes} from "node:crypto";
import {cookies} from "next/headers";
import {supabaseAdmin} from "./supabase-admin";

export const DEVICE_COOKIE=process.env.NODE_ENV==="production"?"__Host-solstone_device":"solstone_device";
export const DEVICE_MAX_AGE=365*24*60*60;
const valid=(s:string|undefined):s is string=>!!s&&/^[a-f0-9]{64}$/.test(s);
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export function deviceLabel(ua:string){
  const platform=/iPhone/i.test(ua)?"iPhone":/iPad/i.test(ua)?"iPad":/Android/i.test(ua)?"Android":/Windows/i.test(ua)?"Windows":/Macintosh/i.test(ua)?"Mac":/Linux/i.test(ua)?"Linux":"Unbekannt";
  const browser=/Edg/i.test(ua)?"Edge":/CriOS|Chrome/i.test(ua)?"Chrome":/FxiOS|Firefox/i.test(ua)?"Firefox":/Safari/i.test(ua)?"Safari":"App / Browser";
  return platform+" · "+browser;
}
export async function registerWorkerDevice(workerId:string,ua:string){
  const current=(await cookies()).get(DEVICE_COOKIE)?.value;
  const secret=valid(current)?current:randomBytes(32).toString("hex");
  const deviceHash=hash(secret);
  // Primary key + ignoreDuplicates ensures two simultaneous first logins
  // cannot replace one another's registration.
  const inserted=await supabaseAdmin.from("worker_device_bindings").upsert({worker_id:workerId,device_hash:deviceHash,device_label:deviceLabel(ua)},{onConflict:"worker_id",ignoreDuplicates:true});
  if(inserted.error)throw inserted.error;
  const {data,error}=await supabaseAdmin.from("worker_device_bindings").select("binding_id,device_hash").eq("worker_id",workerId).maybeSingle();
  if(error)throw error;
  return data?.device_hash===deviceHash?{secret,bindingId:String(data.binding_id)}:null;
}
export async function matchesWorkerDevice(workerId:string,bindingId?:string){
  if(!bindingId||!/^[a-f0-9-]{36}$/i.test(bindingId))return false;
  const secret=(await cookies()).get(DEVICE_COOKIE)?.value;
  if(!valid(secret))return false;
  const {data,error}=await supabaseAdmin.from("worker_device_bindings").select("binding_id,device_hash").eq("worker_id",workerId).maybeSingle();
  if(error)throw error;
  return data?.binding_id===bindingId&&data?.device_hash===hash(secret);
}
