import {NextRequest,NextResponse} from "next/server";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../lib/supabase-admin";
export const dynamic="force-dynamic";
export async function POST(req:NextRequest){
 const user=await getVerifiedAppUser();
 if(!user)return NextResponse.json({error:"Unauthorized"},{status:401,headers:{"Cache-Control":"no-store"}});
 if(req.headers.get("origin")!==req.nextUrl.origin)return NextResponse.json({error:"Forbidden"},{status:403});
 try{
  const {language}=await req.json();
  if(!["de","ba","en","cz","uz"].includes(language))return NextResponse.json({error:"Invalid language"},{status:400});
  const {error}=await db.from("workers").update({notes_language:language}).eq("id",Number(user.id));
  if(error)throw error;
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Language update unavailable"},{status:503});}
}
