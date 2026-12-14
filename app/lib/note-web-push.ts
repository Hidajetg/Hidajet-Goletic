import {createPrivateKey,createSign} from "node:crypto";
import {supabaseAdmin as db} from "./supabase-admin";
const toB64=(object:object)=>Buffer.from(JSON.stringify(object)).toString("base64url");
const privateKey=()=>process.env.SOLSTONE_NOTES_VAPID_PRIVATE||"";
const publicKey=()=>process.env.SOLSTONE_NOTES_VAPID_PUBLIC||"";
const approved=(endpoint:string)=>{
 try{
  if(endpoint.length>4096)return false;
  const u=new URL(endpoint),host=u.hostname.toLowerCase();
  return u.protocol==="https:"&&!u.username&&!u.password&&(!u.port||u.port==="443")&&
   (host==="fcm.googleapis.com"||
    host==="updates.push.services.mozilla.com"||host.endsWith(".push.services.mozilla.com")||
    host==="web.push.apple.com"||host.endsWith(".push.apple.com")||
    host==="notify.windows.com"||host.endsWith(".notify.windows.com"));
 }catch{return false;}
};
export const allowedNoteWebPushEndpoint=approved;
export const noteVapidPublicKey=()=>publicKey();
export const noteWebPushConfigured=()=>privateKey().length>0&&publicKey().length>0;
const key=()=>{
 const pub=Buffer.from(publicKey(),"base64url");
 if(pub.length!==65||pub[0]!==4||Buffer.from(privateKey(),"base64url").length!==32)throw Error("VAPID key invalid");
 return createPrivateKey({key:{kty:"EC",crv:"P-256",x:pub.subarray(1,33).toString("base64url"),y:pub.subarray(33).toString("base64url"),d:privateKey()},format:"jwk"});
};
function jwt(audience:string){
 const header=toB64({typ:"JWT",alg:"ES256"});
 const payload=toB64({aud:audience,exp:Math.floor(Date.now()/1000)+3600*12,sub:"https://solstone.vercel.app"});
 const body=header+"."+payload;
 const signature=createSign("SHA256").update(body).sign({key:key(),dsaEncoding:"ieee-p1363"}).toString("base64url");
 return body+"."+signature;
}
/** Empty-payload Web Push. The service worker displays a generic reminder,
 * so no personal text is sent to external push services. */
export async function notifyNoteWebPush(workerId:string):Promise<number>{
 if(!noteWebPushConfigured())return 0;
 try{
  const {data,error}=await db.from("solstone_note_web_push").select("endpoint")
   .eq("worker_id",workerId).limit(20);
  if(error)throw error;
  let sent=0;
  for(const entry of data||[]){
   const endpoint=String(entry.endpoint||"");
   if(!approved(endpoint))continue;
   try{
    const origin=new URL(endpoint).origin;
    const response=await fetch(endpoint,{method:"POST",headers:{
     "Authorization":"vapid t="+jwt(origin)+", k="+publicKey(),
     "TTL":"3600","Urgency":"normal","Content-Length":"0",
    },redirect:"error",signal:AbortSignal.timeout(7000)});
    if(response.ok){sent++;continue;}
    if(response.status===404||response.status===410){
     await db.from("solstone_note_web_push").delete().eq("worker_id",workerId).eq("endpoint",endpoint);
    }else console.error("Notes WebPush provider response",response.status);
   }catch(e){console.error("Notes WebPush endpoint unavailable",e instanceof Error?e.name:"error");}
  }
  return sent;
 }catch(e){console.error("Notes WebPush failed",e instanceof Error?e.name:"error");return 0;}
}
