import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getVerifiedAdmin } from "../../lib/verified-dashboard-admin";
import { supabaseAdmin as db } from "../../lib/supabase-admin";
import { isSameOriginChatMutation } from "../../lib/team-chat";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const bucket = "invoice-review-private";
const table = "invoice_review_requests";
const fields = "id,baustelle_id,status,offer_path,offer_name,invoice_path,invoice_name,report,result,requested_at,approved_at,updated_at";
const json = (body: unknown, status=200) => NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const validSite = (v: unknown) => Number.isSafeInteger(Number(v)) && Number(v)>0;
const validId = (v: unknown) => typeof v==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const kindOk = (v: unknown): v is "offer"|"invoice" => v==="offer"||v==="invoice";

async function archivedReport(site:number) {
  const {data,error}=await db.rpc("invoice_review_report",{p_site:site});
  if(error) throw error;
  return data;
}
async function loadReview(site:number) {
  const {data,error}=await db.from(table).select(fields).eq("baustelle_id",site).maybeSingle();
  if(error) throw error;
  return data;
}
async function signed(path:string|null) {
  if(!path)return null;
  const {data,error}=await db.storage.from(bucket).createSignedUrl(path,3600);
  return error?null:data.signedUrl;
}
async function detail(site:number) {
  const report=await archivedReport(site);
  if(!report)return json({error:"Nur archivierte Baustellen sind zulässig."},404);
  const review=await loadReview(site);
  const [offerUrl,invoiceUrl]=await Promise.all([signed(review?.offer_path??null),signed(review?.invoice_path??null)]);
  return json({report:review?.report??report,review,offerUrl,invoiceUrl});
}
export async function GET(request:NextRequest){
  if(!await getVerifiedAdmin())return json({error:"Forbidden"},403);
  try{
    const site=request.nextUrl.searchParams.get("site");
    if(site!==null)return validSite(site)?await detail(Number(site)):json({error:"Ungültige Baustelle."},400);
    const {data,error}=await db.from("baustellen").select("id,naziv,lokacija").eq("status","Archiv").order("naziv");
    if(error)throw error;
    return json({sites:data??[]});
  }catch(e){console.error("Invoice review GET failed",e instanceof Error?e.message:"database");return json({error:"Daten konnten nicht geladen werden."},503);}
}

export async function POST(request:NextRequest){
  if(!isSameOriginChatMutation(request))return json({error:"Forbidden"},403);
  const admin=await getVerifiedAdmin();
  if(!admin)return json({error:"Forbidden"},403);
  try{
    const body=await request.json();
    if(!validSite(body.site))return json({error:"Ungültige Baustelle."},400);
    const site=Number(body.site);
    const report=await archivedReport(site);
    if(!report)return json({error:"Nur archivierte Baustellen sind zulässig."},404);
    let review=await loadReview(site);
    if(body.action==="open"){
      if(!review){
        const {error}=await db.from(table).upsert({baustelle_id:site,created_by:Number(admin.id)},{onConflict:"baustelle_id",ignoreDuplicates:true});
        if(error)throw error;
      }
      return detail(site);
    }
    if(!review||!validId(body.id)||body.id!==review.id)return json({error:"Prüfung nicht gefunden."},404);
    if(body.action==="sign"){
      if(review.status!=="draft"||!kindOk(body.kind))return json({error:"Dokumente können nur im Entwurf geändert werden."},409);
      const path=review.id+"/"+body.kind+"/"+randomUUID()+".pdf";
      const {data,error}=await db.storage.from(bucket).createSignedUploadUrl(path);
      if(error)throw error;
      return json({path,token:data.token});
    }
    if(body.action==="attach"){
      if(review.status!=="draft"||!kindOk(body.kind))return json({error:"Prüfung ist gesperrt."},409);
      const kind=body.kind;
      const path=String(body.path??"");
      const prefix=review.id+"/"+kind+"/";
      const file=path.slice(prefix.length);
      const name=String(body.name??"").replace(/[\x00-\x1f\x7f]/g,"").trim().slice(0,200);
      if(!path.startsWith(prefix)||!validId(file.replace(/\.pdf$/,""))||!file.endsWith(".pdf")||!name.toLowerCase().endsWith(".pdf"))return json({error:"Ungültiges PDF."},400);
      const {data:objects,error:storageError}=await db.storage.from(bucket).list(prefix.slice(0,-1),{search:file,limit:10});
      if(storageError)throw storageError;
      const object=objects?.find(o=>o.name===file);
      if(!object||Number(object.metadata?.size)<=0||Number(object.metadata?.size)>20971520||object.metadata?.mimetype!=="application/pdf")return json({error:"PDF fehlt oder ist ungültig."},400);
      const patch=kind==="offer"?{offer_path:path,offer_name:name}:{invoice_path:path,invoice_name:name};
      const {data,error}=await db.from(table).update({...patch,updated_at:new Date().toISOString()}).eq("id",review.id).eq("status","draft").select("id").maybeSingle();
      if(error)throw error;
      if(!data)return json({error:"Prüfung wurde inzwischen geändert."},409);
      return detail(site);
    }
    if(body.action==="start"){
      if(review.status!=="draft"||!review.offer_path)return json({error:"Bitte zuerst ein Angebot hinzufügen."},409);
      // Freeze the source data and document paths before handing off to ChatGPT.
      const now=new Date().toISOString();
      const {data,error}=await db.from(table).update({status:"pending",report,result:null,requested_at:now,updated_at:now})
        .eq("id",review.id).eq("status","draft").eq("updated_at",review.updated_at).select("id").maybeSingle();
      if(error)throw error;
      if(!data)return json({error:"Prüfung wurde inzwischen geändert. Bitte neu laden."},409);
      return detail(site);
    }
    if(body.action==="reopen"){
      if(!["pending","completed"].includes(review.status))return json({error:"Prüfung kann nicht geöffnet werden."},409);
      const {data,error}=await db.from(table).update({status:"draft",report:null,result:null,requested_at:null,updated_at:new Date().toISOString()})
        .eq("id",review.id).eq("status",review.status).eq("updated_at",review.updated_at).select("id").maybeSingle();
      if(error)throw error;
      if(!data)return json({error:"Prüfung wurde inzwischen geändert."},409);
      return detail(site);
    }
    if(body.action==="approve"){
      if(review.status!=="completed"||!review.invoice_path||body.confirm!==true)return json({error:"Ergebnis und Rechnung müssen vor der Freigabe vorliegen."},409);
      const now=new Date().toISOString();
      const {data,error}=await db.from(table).update({status:"approved",approved_at:now,approved_by:Number(admin.id),updated_at:now})
        .eq("id",review.id).eq("status","completed").eq("updated_at",review.updated_at).select("id").maybeSingle();
      if(error)throw error;
      if(!data)return json({error:"Prüfung wurde inzwischen geändert."},409);
      return detail(site);
    }
    return json({error:"Unbekannte Aktion."},400);
  }catch(e){console.error("Invoice review POST failed",e instanceof Error?e.message:"database");return json({error:"Aktion fehlgeschlagen."},503);}
}
