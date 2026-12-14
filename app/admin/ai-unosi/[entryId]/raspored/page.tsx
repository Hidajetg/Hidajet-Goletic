import Link from "next/link";
import {notFound} from "next/navigation";
import {getVerifiedAdmin} from "../../../../lib/verified-dashboard-admin";
import {supabaseAdmin as db} from "../../../../lib/supabase-admin";
import OfferMaterialPlan from "../../OfferMaterialPlan";

export const dynamic="force-dynamic";
export default async function OfferAllocationPage({params}:{params:Promise<{entryId:string}>}){
 const admin=await getVerifiedAdmin();
 if(!admin)return <main style={{background:"#070b13",color:"#f8fafc",minHeight:"100vh",padding:24}}>
  <p>Za raspored pozicija potrebna je prijava administratora.</p>
  <Link href="/login" style={{color:"#93c5fd"}}>Prijavi se</Link>
 </main>;
 const {entryId}=await params;
 if(!/^[a-f0-9-]{36}$/i.test(entryId))notFound();
 const {data:offer,error}=await db.from("baustelle_ai_info")
  .select("id,baustelle_id,kind,title,status")
  .eq("id",entryId).maybeSingle();
 if(error)throw Error("Ponuda trenutno nije dostupna.");
 if(!offer||offer.kind!=="angebot")notFound();
 const {data:site}=await db.from("baustellen").select("naziv").eq("id",offer.baustelle_id).maybeSingle();
 return <main style={{background:"#070b13",minHeight:"100vh",color:"#f8fafc",padding:"18px 12px 64px"}}>
  <div style={{maxWidth:1180,margin:"0 auto"}}>
   <nav style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
    <Link href={`/admin/ai-unosi?siteId=${offer.baustelle_id}&kind=angebot`} style={{color:"#93c5fd",textDecoration:"none"}}>← Nazad na ponude</Link>
    <Link href={`/baustellen/${offer.baustelle_id}`} style={{color:"#cbd5e1",textDecoration:"none"}}>Otvori gradilište</Link>
   </nav>
   <h1 style={{fontSize:"clamp(23px,3vw,32px)",margin:"24px 0 8px"}}>Rasporedi pozicije iz ponude</h1>
   <p style={{color:"#cbd5e1",margin:"0 0 8px"}}><strong>{site?.naziv||"Gradilište"}</strong> · {offer.title}</p>
   <p style={{fontSize:14,color:"#94a3b8",margin:"0 0 18px"}}>Za svaku poziciju označi da li je uključena u plan, odredi materijal ili rad i dodijeli je prostoriji. Jednu poziciju možeš podijeliti na više prostorija uz kontrolu ukupne količine. Potvrđene stavke će radnici vidjeti u odgovarajućim prostorijama.</p>
   <OfferMaterialPlan entryId={entryId} siteId={Number(offer.baustelle_id)} autoLoad/>
  </div>
 </main>;
}
