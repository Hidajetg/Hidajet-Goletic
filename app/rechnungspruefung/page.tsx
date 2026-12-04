import { redirect } from "next/navigation";
import { getVerifiedAppUser } from "../lib/verified-dashboard-admin";
import InvoiceReviewWorkspace from "./InvoiceReviewWorkspace";

export const dynamic = "force-dynamic";

export default async function RechnungspruefungPage() {
  const user = await getVerifiedAppUser();
  if (!user) redirect("/");
  if (!user.isAdmin) redirect("/dashboard");
  return <InvoiceReviewWorkspace />;
}
