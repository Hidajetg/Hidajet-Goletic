import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedAppUser } from "../lib/verified-dashboard-admin";

export const dynamic = "force-dynamic";

export default async function EkonomijaPage() {
  const user = await getVerifiedAppUser();
  if (!user) redirect("/");
  if (!user.isAdmin) redirect("/dashboard");
  return (
    <main style={{minHeight:"100dvh",background:"#000",color:"#fff",padding:16}}>
      <Link href="/dashboard" style={{color:"#60a5fa",textDecoration:"none"}}>← Dashboard</Link>
      <h1 style={{fontSize:24,marginTop:20}}>Ekonomija</h1>
    </main>
  );
}
