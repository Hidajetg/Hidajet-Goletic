import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../lib/supabase-admin";
import {planContext,comparePlan} from "../../lib/offer-plan-server";
import {allowedOfferSite} from "../../lib/offer-plan-access";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:NextRequest){
 const user=await getVerifiedAppUser();if(!user)return reply({error:"login"},401);
 const siteId=Number(req.nextUrl.searchParams.get("siteId")),roomId=Number(req.nextUrl.searchParams.get("roomId")||0);
 if(!Number.isSafeInteger(siteId)||siteId<=0||!Number.isSafeInteger(roomId)||roomId<0||(!user.isAdmin&&!roomId))return reply({error:"invalid"},400);
 try{
 const {data:site,error}=await db.from("baustellen").select("id,status").eq("id",siteId).maybeSingle();
 if(error||!site||(!user.isAdmin&&site.status!=="Aktiv"))return reply({error:"forbidden"},403);
 if(!await allowedOfferSite(siteId,user))return reply({error:"Gradilište nije dodijeljeno radniku."},403);
 const ctx=await planContext(siteId);if(roomId&&!ctx.rooms.some(r=>r.id===roomId))return reply({error:"room"},404);
 // Radnici vide samo zbirnu kontrolu vlastite odabrane prostorije,
 // bez identiteta drugih radnika i bez pojedinačnih zapisa.
 const comparison=await comparePlan(siteId,ctx,roomId||undefined);
 if(!user.isAdmin)return reply({
  locked:!!ctx.sourceId,
  rows:comparison.rows.map(({position,name,quantity,unit,kind,names,actual})=>({position,name,quantity,unit,kind,names,actual})),
  unmatched:comparison.unmatched.map(({kind,name,quantity,unit})=>({kind,name,quantity,unit})),
 });
 return reply({locked:!!ctx.sourceId,sourceId:ctx.sourceId,...comparison});
 }catch(e){console.error("Read offer plan",e);return reply({error:"load"},503)}
}
