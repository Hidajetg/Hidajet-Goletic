import { redirect } from "next/navigation";
import { getVerifiedAppUser } from "../lib/verified-dashboard-admin";
import InvoiceReviewWorkspace from "./InvoiceReviewWorkspace";

export const dynamic = "force-dynamic";

export default async function RechnungspruefungPage({searchParams}:{searchParams:Promise<{site?:string|string[]}>}) {
  const user = await getVerifiedAppUser();
  if (!user) redirect("/");
  if (!user.isAdmin) redirect("/dashboard");
  const {site}=await searchParams;
  const initialSite=typeof site==="string"&&/^\d+$/.test(site)&&Number.isSafeInteger(Number(site))&&Number(site)>0?site:"";
  return <InvoiceReviewWorkspace key={initialSite} initialSite={initialSite}/>;
}
