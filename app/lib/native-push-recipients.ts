import { supabaseAdmin } from "./supabase-admin";
import { currentViennaDate, type ChatRoom } from "./team-chat";
import { nativePushConfigured, notifyNativeWorkers } from "./native-push";

export async function notifyAuthorizedChatRoom(room:ChatRoom,senderId:string){
  if(!nativePushConfigured())return;
  try{
    const {data:workers,error}=await supabaseAdmin.from("workers").select("id,name,role,active").eq("active",true).limit(500);
    if(error)throw error;
    const candidates=(workers??[]).filter(w=>String(w.id)!==senderId);
    let ids:string[]=[];
    if(room.kind==="private"){
      const {data:members,error:memberError}=await supabaseAdmin.from("solstone_chat_members").select("worker_id").eq("room_id",room.id);
      if(memberError)throw memberError;
      const allowed=new Set((members??[]).map(m=>String(m.worker_id)));
      ids=candidates.filter(w=>allowed.has(String(w.id))).map(w=>String(w.id));
    }else if(room.kind==="site"){
      // Chat visibility is independent of notification eligibility.
      if (room.site_id !== null) {
        const {data:site,error:siteError}=await supabaseAdmin.from("baustellen")
          .select("id").eq("id",room.site_id).eq("status","Aktiv").maybeSingle();
        if(siteError)throw siteError;
        if(site){
          const {data:assignments,error:assignmentError}=await supabaseAdmin.from("work_calendar")
            .select("worker_name").eq("datum",currentViennaDate()).eq("baustelle_id",room.site_id);
          if(assignmentError)throw assignmentError;
          const scheduled=new Set((assignments??[]).map(a=>String(a.worker_name)));
          // Calendar uses worker names; ambiguous active names must not misroute a notification.
          const counts=new Map<string,number>();
          for(const w of workers??[])counts.set(String(w.name),(counts.get(String(w.name))??0)+1);
          ids=candidates.filter(w=>scheduled.has(String(w.name))&&counts.get(String(w.name))===1).map(w=>String(w.id));
        }
      }
    }else if(room.kind==="announcements")ids=candidates.map(w=>String(w.id));
    await notifyNativeWorkers(ids,"chat");
  }catch{console.error("Solstone authorized native push failed");}
}

export async function notifyScheduledArbeitsinfo(siteId:string,senderId:string){
  try{
    const {data:assignments,error}=await supabaseAdmin.from("work_calendar").select("worker_name").eq("datum",currentViennaDate()).eq("baustelle_id",siteId);
    if(error)throw error;
    const names=[...new Set((assignments??[]).map(a=>String(a.worker_name)))];
    if(!names.length)return;
    const {data:workers,error:workerError}=await supabaseAdmin.from("workers").select("id,name").eq("active",true).in("name",names);
    if(workerError)throw workerError;
    const counts=new Map<string,number>();
    for(const w of workers??[])counts.set(String(w.name),(counts.get(String(w.name))??0)+1);
    const recipients=(workers??[]).filter(w=>String(w.id)!==senderId&&counts.get(String(w.name))===1).map(w=>String(w.id));
    await notifyNativeWorkers(recipients,"chat","arbeitsinfo");
  }catch{console.error("Solstone Arbeitsinfo native dispatch failed");}
}
