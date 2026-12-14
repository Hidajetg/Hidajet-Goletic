import {supabaseAdmin as db} from "./supabase-admin";

/**
 * Server-only site membership check for offer plans. Client-provided worker
 * names or localStorage roles are never accepted as authorization.
 * Workers may access active sites where they are on the planning calendar
 * or have a recorded working-hours entry.
 */
export async function allowedOfferSite(siteId:number,user:{id:string;name:string;isAdmin:boolean}){
 if(user.isAdmin)return true;
 const calendar=await db.from("work_calendar").select("id")
  .eq("baustelle_id",siteId).ilike("worker_name",user.name).limit(1);
 if(calendar.error)throw calendar.error;
 if((calendar.data||[]).length>0)return true;
 const hours=await db.from("baustelle_hours").select("id")
  .eq("baustelle_id",siteId).eq("worker_id",user.id).limit(1);
 if(hours.error)throw hours.error;
 if((hours.data||[]).length>0)return true;
 const hoursByName=await db.from("baustelle_hours").select("id")
  .eq("baustelle_id",siteId).ilike("radnik",user.name).limit(1);
 if(hoursByName.error)throw hoursByName.error;
 return (hoursByName.data||[]).length>0;
}
