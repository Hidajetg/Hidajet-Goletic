import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
import {normalizeAppLanguage} from "../../../lib/language";
export const dynamic="force-dynamic";
export const runtime="nodejs";
const texts={
 ba:{private:"Privatni podsjetnik",all:"Napomena administratora"},
 de:{private:"Private Erinnerung",all:"Mitteilung der Administration"},
 en:{private:"Personal reminder",all:"Administrator note"},
 cz:{private:"Soukromá připomínka",all:"Zpráva administrátora"},
 uz:{private:"Shaxsiy eslatma",all:"Administrator eslatmasi"},
};
export async function GET(req:NextRequest){
 const user=await getVerifiedAppUser();
 const headers={"Cache-Control":"private, no-store"};
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401,headers});
 try{
  const lang=normalizeAppLanguage(req.nextUrl.searchParams.get("lang")||"de");
  const now=new Date(),earliest=new Date(now.getTime()-10*60000).toISOString();
  const [broadcasts,personal]=await Promise.all([
   db.from("solstone_user_notes").select("id,worker_id,broadcast_at,translations,title,body")
    .eq("scope","all").gte("broadcast_at",earliest).order("broadcast_at",{ascending:false}).limit(5),
   db.from("solstone_user_notes").select("id,remind_at,title")
    .eq("scope","private").eq("worker_id",Number(user.id))
    .lte("remind_at",now.toISOString()).gte("remind_at",earliest)
    .is("acknowledged_at",null).order("remind_at",{ascending:false}).limit(1)
  ]);
  if(broadcasts.error||personal.error)throw broadcasts.error||personal.error;
  const broadcastsRows=broadcasts.data||[];
  const seen=broadcastsRows.length?await db.from("solstone_note_reads").select("note_id")
   .eq("worker_id",Number(user.id)).in("note_id",broadcastsRows.map(n=>n.id)):{data:[],error:null};
  if(seen.error)throw seen.error;
  const seenIds=new Set((seen.data||[]).map(x=>Number(x.note_id)));
  const latest=broadcastsRows.find(b=>!seenIds.has(Number(b.id))&&String(b.worker_id)!==user.id);
  const own=personal.data?.[0];
  const broadcastAt=latest?new Date(latest.broadcast_at).getTime():0;
  const personalAt=own?new Date(own.remind_at).getTime():0;
  if(latest&&broadcastAt>=personalAt){
   const translated=latest.translations?.[lang]||null;
   const body=String(translated?.body||latest.body||"").slice(0,160);
   const title=String(translated?.title||latest.title||texts[lang].all).slice(0,100);
   return NextResponse.json({title,body:body||texts[lang].all,route:"/private-notes?view=all"},{headers});
  }
  if(own)return NextResponse.json({
   title:texts[lang].private,body:String(own.title||texts[lang].private).slice(0,160),
   route:"/private-notes?view=private"
  },{headers});
  return NextResponse.json({title:"Solstone",body:texts[lang].all,route:"/private-notes?view=all"},{headers});
 }catch(e){console.error("Notes preview unavailable",e);return NextResponse.json({error:"Unavailable"},{status:503,headers});}
}
