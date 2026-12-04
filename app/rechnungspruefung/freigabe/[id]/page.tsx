import {redirect} from "next/navigation";
import {getVerifiedAppUser} from "../../../lib/verified-dashboard-admin";
import InvoiceReviewWorkspace from "../../InvoiceReviewWorkspace";

export const dynamic = "force-dynamic";
export default async function InvoiceApprovalPage({params}:{params:Promise<{id:string}>}){
  const user=await getVerifiedAppUser();
  if(!user)redirect("/");
  if(!user.isAdmin)redirect("/dashboard");
  const {id}=await params;
  if(!/^\d+$/.test(id)||!Number.isSafeInteger(Number(id))||Number(id)<=0)redirect("/rechnungspruefung");
  return <InvoiceReviewWorkspace key={id} initialSite={id} finalReview/>;
}
