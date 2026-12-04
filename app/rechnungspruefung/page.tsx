import Link from "next/link";
import { redirect } from "next/navigation";
import { getVerifiedAppUser } from "../lib/verified-dashboard-admin";

export const dynamic = "force-dynamic";

export default async function RechnungspruefungPage() {
  const user = await getVerifiedAppUser();
  if (!user) redirect("/");
  if (!user.isAdmin) redirect("/dashboard");

  return (
    <main style={{ background: "#000", color: "#fff", minHeight: "100dvh", padding: "20px", boxSizing: "border-box" }}>
      <Link href="/dashboard" aria-label="Zurück zum Dashboard" style={{ color: "#93c5fd", textDecoration: "none", display: "inline-flex", alignItems: "center", minHeight: 44, fontWeight: 600 }}>
        ← Dashboard
      </Link>
      <h1 style={{ fontSize: "clamp(23px, 4vw, 32px)", fontWeight: 700, margin: "12px 0" }}>🧾 Rechnungsprüfung</h1>
    </main>
  );
}
