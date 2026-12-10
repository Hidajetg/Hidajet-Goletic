import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdmin } from "../../../lib/verified-dashboard-admin";
import { supabaseAdmin } from "../../../lib/supabase-admin";

const reply = (data: unknown, status=200) => NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(req:NextRequest){
  if(req.headers.get("origin")!==req.nextUrl.origin || !await getVerifiedAdmin())return reply({error:"forbidden"},403);
  let body: {siteId?:unknown;confirm?:unknown};
  try{body=await req.json();}catch{return reply({error:"invalid"},400);}
  const id=typeof body?.siteId==="string"&&/^\d+$/.test(body.siteId)?Number(body.siteId):body?.siteId;
  if(typeof id!=="number"||!Number.isSafeInteger(id)||id<=0||body.confirm!==true)return reply({error:"invalid"},400);
  const {data,error}=await supabaseAdmin.rpc("admin_delete_baustelle",{p_site_id:id});
  if(error){console.error("Admin site deletion failed",error.code,error.message);return reply({error:"delete_failed"},500);}
  if(data!==true)return reply({error:"not_found"},404);
  return reply({ok:true});
}
