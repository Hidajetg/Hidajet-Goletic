"use client";

import Link from "next/link";
import { infoMessageText } from "../lib/admin-hours-alert-text";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { type AppLanguage, saveAppLanguage, readAppLanguage } from "../lib/language";
import "./original-dashboard.css";
import AdminDashboardExtras from "./AdminDashboardExtras";
import WorkerDashboardSchedule from "./WorkerDashboardSchedule";
import AdminAiFloating from "./AdminAiFloating";
import AdminBroadcastNotice from "./AdminBroadcastNotice";

type UserRole = "admin" | "worker";

type StoredUser = {
  id: string;
  name: string;
  role: UserRole;
};

const translations: Record<string, Record<string, string>> = {
  de: {
    welcome: "Willkommen",
    baustelle: "Baustelle",
    hours: "Stunden",
    calendar: "Kalender",
    info: "Info",
    cars: "Autos",
    car: "Auto",
    materialOrder: "Material bestellen",
    adminMaterial: "Material",
    privateNote: "Meine Notizen",
    projects: "Projekte",
    workerProjects: "Meine Projekte",
    employees: "Mitarbeiter",
    logout: "Abmelden",
    noMessages: "Aktuell gibt es keine Info-Nachrichten.",
    message: "Nachricht",
    checking: "Anmeldung wird geprüft...",
  },

  ba: {
    welcome: "Dobrodošao",
    baustelle: "Baustelle",
    hours: "Sati",
    calendar: "Kalendar",
    info: "Info",
    cars: "Auta",
    car: "Auto",
    materialOrder: "Naruči materijal",
    adminMaterial: "Materijal",
    privateNote: "Moje napomene",
    projects: "Projekti",
    workerProjects: "Moji projekti",
    employees: "Radnici",
    logout: "Odjava",
    noMessages: "Trenutno nema info poruka.",
    message: "poruka",
    checking: "Provjera prijave...",
  },

  uz: {
    welcome: "Xush kelibsiz",
    baustelle: "Ish joyi",
    hours: "Soatlar",
    calendar: "Kalendar",
    info: "Info",
    cars: "Mashinalar",
    car: "Mashina",
    materialOrder: "Material buyurtma",
    adminMaterial: "Material",
    privateNote: "Mening eslatmalarim",
    projects: "Loyihalar",
    workerProjects: "Mening loyihalarim",
    employees: "Xodimlar",
    logout: "Chiqish",
    noMessages: "Hozircha xabar yo‘q.",
    message: "xabar",
    checking: "Kirish tekshirilmoqda...",
  },

  en: {
    welcome: "Welcome",
    baustelle: "Construction site",
    hours: "Hours",
    calendar: "Calendar",
    info: "Info",
    cars: "Cars",
    car: "Car",
    materialOrder: "Order material",
    adminMaterial: "Material",
    privateNote: "My notes",
    projects: "Projects",
    workerProjects: "My projects",
    employees: "Employees",
    logout: "Logout",
    noMessages: "There are currently no info messages.",
    message: "message",
    checking: "Checking login...",
  },

  cz: {
    welcome: "Vítejte",
    baustelle: "Stavba",
    hours: "Hodiny",
    calendar: "Kalendář",
    info: "Info",
    cars: "Auta",
    car: "Auto",
    materialOrder: "Objednat materiál",
    adminMaterial: "Materiál",
    privateNote: "Moje poznámky",
    projects: "Projekty",
    workerProjects: "Moje projekty",
    employees: "Pracovníci",
    logout: "Odhlásit se",
    noMessages: "Aktuálně nejsou žádné informační zprávy.",
    message: "zpráva",
    checking: "Kontrola přihlášení...",
  },
};

function normalizeRole(value: unknown): UserRole | null {
  return String(value || "").toLowerCase() === "admin"
    ? "admin"
    : String(value || "").toLowerCase() === "worker"
      ? "worker"
      : null;
}

function getJsonUser(key: string): Partial<StoredUser> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const parsed = JSON.parse(raw);

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const id =
      parsed.id ??
      parsed.worker_id ??
      parsed.workerId ??
      parsed.user_id ??
      parsed.userId ??
      "";

    const name =
      parsed.name ??
      parsed.worker_name ??
      parsed.workerName ??
      parsed.user_name ??
      parsed.userName ??
      "";

    const role =
      parsed.role ??
      parsed.worker_role ??
      parsed.workerRole ??
      parsed.user_role ??
      parsed.userRole ??
      "";

    return {
      id: String(id || ""),
      name: String(name || ""),
      role: normalizeRole(role) || undefined,
    };
  } catch {
    return null;
  }
}

function readStoredUser(): StoredUser | null {
  const directName =
    localStorage.getItem("worker_name") ||
    localStorage.getItem("userName") ||
    localStorage.getItem("user_name") ||
    localStorage.getItem("name") ||
    "";

  const directRole =
    localStorage.getItem("worker_role") ||
    localStorage.getItem("userRole") ||
    localStorage.getItem("role") ||
    "";

  const directId =
    localStorage.getItem("worker_id") ||
    localStorage.getItem("user_id") ||
    "";

  const role = normalizeRole(directRole);

  if (directName && role) {
    return {
      id: String(directId || directName),
      name: directName,
      role,
    };
  }

  const jsonKeys = [
    "currentWorker",
    "worker",
    "loggedWorker",
    "selectedWorker",
    "currentUser",
    "loggedUser",
    "user",
    "loginUser",
    "baustelle_user",
    "stone_user",
    "app_user",
  ];

  for (const key of jsonKeys) {
    const candidate = getJsonUser(key);

    if (candidate?.name && candidate?.role) {
      return {
        id: String(candidate.id || candidate.name),
        name: String(candidate.name),
        role: candidate.role,
      };
    }
  }

  return null;
}

export default function DashboardPage() {
  const router = useRouter();

  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [workerName, setWorkerName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  const [messages, setMessages] = useState<any[]>([]);
  const [todayPlans, setTodayPlans] = useState<any[]>([]);
  const [materialOrders, setMaterialOrders] = useState<any[]>([]);
  const [carWarnings, setCarWarnings] = useState<any[]>([]);
  const [assignedCars, setAssignedCars] = useState<{id:number;name:string;plate:string|null}[]>([]);

  const [lang, setLang] = useState("ba");

  const t = translations[lang] || translations.ba;

  useEffect(() => {
    const savedLang = readAppLanguage("ba");
    setLang(savedLang);

    initializeDashboard();
    const refreshInfo=()=>{const id=localStorage.getItem("worker_id");if(id)void loadMessages(id);};
    window.addEventListener("solstone-info-changed",refreshInfo);
    return ()=>window.removeEventListener("solstone-info-changed",refreshInfo);
  }, []);

  useEffect(() => {
    if(authLoading||authError||!workerName)return;
    const language=["de","ba","en","cz","uz"].includes(lang)?lang:"de";
    void fetch("/api/notes/language",{method:"POST",credentials:"same-origin",
      headers:{"Content-Type":"application/json"},body:JSON.stringify({language})}).catch(()=>{});
    if("serviceWorker" in navigator){
      void navigator.serviceWorker.getRegistration("/").then(reg=>
        reg?.active?.postMessage({type:"SOLSTONE_NOTES_LANGUAGE",language})
      ).catch(()=>{});
    }
  },[lang,authLoading,authError,workerName]);

  useEffect(() => {
    if (authLoading || authError || isAdmin || !workerName) {
      setAssignedCars([]);
      return;
    }
    const controller = new AbortController();
    let busy = false;
    async function refreshCar() {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const response = await fetch("/api/vehicle-fuel", {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) setAssignedCars([]);
          return;
        }
        const data = await response.json();
        if (!controller.signal.aborted) setAssignedCars(!data.isAdmin && Array.isArray(data.cars) ? data.cars : []);
      } catch {} finally { busy = false; }
    }
    void refreshCar();
    const timer = window.setInterval(refreshCar, 60000);
    window.addEventListener("focus", refreshCar);
    document.addEventListener("visibilitychange", refreshCar);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshCar);
      document.removeEventListener("visibilitychange", refreshCar);
    };
  }, [authLoading, authError, isAdmin, workerName]);

  async function initializeDashboard() {
    setAuthLoading(true);

    setAuthError("");
    let user: StoredUser;
    try {
      const response = await fetch("/api/auth/login", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (response.status === 401 || response.status === 403) {
        // The old home page trusted an expired localStorage login. Stop here
        // and ask for a normal PIN login; keep the saved preferred username.
        router.replace("/login");
        return;
      }
      if (!response.ok) throw new Error("Sigurna prijava trenutno nije dostupna.");
      const result = await response.json();
      const verified = result?.user;
      const role = normalizeRole(verified?.role);
      if (!result?.authenticated || !role || !verified?.name ||
          !/^\d+$/.test(String(verified?.id || ""))) {
        router.replace("/login");
        return;
      }
      user = { id: String(verified.id), name: String(verified.name), role };
    } catch (error) {
      console.error("Dashboard authentication unavailable", error);
      setAuthError("Prijava se trenutno ne može provjeriti. Pokušaj ponovo.");
      setAuthLoading(false);
      return;
    }

    const adminStatus = user.role === "admin";

    setWorkerName(user.name);
    setIsAdmin(adminStatus);

    // Ostavlja stare module kompatibilnim s novim loginom.
    localStorage.setItem("worker_id", user.id);
    localStorage.setItem("worker_name", user.name);
    localStorage.setItem("worker_role", user.role);
    localStorage.setItem("user_id", user.id);
    localStorage.setItem("userName", user.name);
    localStorage.setItem("userRole", user.role);
    localStorage.setItem("role", user.role);
    localStorage.setItem("loggedIn", "true");
    localStorage.setItem("isLoggedIn", "true");

    await Promise.all([
      loadMessages(user.id),
      loadTodayPlans(user.name, adminStatus),
      loadMaterialOrders(),
      adminStatus ? loadCarWarnings() : Promise.resolve(),
    ]);

    if (!adminStatus) {
      setCarWarnings([]);
    }

    setAuthLoading(false);
  }

  function clearStoredUser() {
    const localKeys = [
      "worker_id",
      "worker_name",
      "worker_role",
      "user_id",
      "userName",
      "user_name",
      "name",
      "role",
      "userRole",
      "loggedIn",
      "isLoggedIn",
      "authenticated",
      "currentWorker",
      "worker",
      "loggedWorker",
      "selectedWorker",
      "currentUser",
      "loggedUser",
      "user",
      "loginUser",
      "baustelle_user",
      "stone_user",
      "app_user",
    ];

    const sessionKeys = [
      "worker_id",
      "worker_name",
      "worker_role",
      "user_id",
      "userName",
      "userRole",
      "loggedIn",
      "isLoggedIn",
    ];

    localKeys.forEach((key) => localStorage.removeItem(key));
    sessionKeys.forEach((key) => sessionStorage.removeItem(key));
  }

  function getTodayLocalDate() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function getOneMonthFromToday() {
    const date = new Date();
    date.setMonth(date.getMonth() + 1);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  async function loadMessages(currentWorkerId: string) {
    if(!currentWorkerId)return;
    try{
      const response=await fetch("/api/info-messages?full=1",{credentials:"include",cache:"no-store"});
      if(!response.ok)throw new Error(String(response.status));
      const data=await response.json();
      setMessages(data.messages??[]);
    }catch{setMessages([]);}
  }

  async function loadTodayPlans(name: string, adminStatus: boolean) {
    const today = getTodayLocalDate();

    let query = supabase
      .from("work_calendar")
      .select("*")
      .eq("datum", today)
      .order("worker_name", { ascending: true });

    if (!adminStatus) {
      query = query.ilike("worker_name", `%${name}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Greška kod učitavanja kalendara:", error);
      setTodayPlans([]);
      return;
    }

    setTodayPlans(data || []);
  }

  async function loadMaterialOrders() {
    const { data, error } = await supabase
      .from("material_orders")
      .select("*")
      .eq("status", "NEW")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Greška kod učitavanja narudžbi materijala:", error);
      setMaterialOrders([]);
      return;
    }

    setMaterialOrders(data || []);
  }

  async function loadCarWarnings() {
    const today = getTodayLocalDate();
    const oneMonth = getOneMonthFromToday();

    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .not("registration_until", "is", null)
      .gte("registration_until", today)
      .lte("registration_until", oneMonth)
      .order("registration_until", { ascending: true });

    if (error) {
      console.error("Greška kod učitavanja upozorenja za vozila:", error);
      setCarWarnings([]);
      return;
    }

    setCarWarnings(data || []);
  }

  function changeLanguage(newLang: AppLanguage) {
    saveAppLanguage(newLang);
    setLang(newLang);
    window.dispatchEvent(new Event("solstone-language-change"));
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } catch (error) {
      console.error("Logout API Fehler:", error);
    }

    clearStoredUser();

    setWorkerName("");
    setIsAdmin(false);

    router.replace("/login");
    router.refresh();
  }

  function formatDateTime(value: string) {
    if (!value) return "";

    return new Date(value).toLocaleString("de-AT", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (authError) {
    return (
      <main style={loadingPageStyle}>
        <div style={loadingBoxStyle}>
          <p role="alert" style={loadingTextStyle}>{authError}</p>
          <button type="button" onClick={() => void initializeDashboard()}
            style={{ background: "#2563eb", border: 0, borderRadius: 9,
              color: "#fff", padding: "12px 18px", cursor: "pointer" }}>
            Pokušaj ponovo
          </button>
        </div>
      </main>
    );
  }

  if (authLoading) {
    return (
      <main style={loadingPageStyle}>
        <div style={loadingBoxStyle}>
          <div style={loadingCircleStyle}>🔐</div>

          <p style={loadingTextStyle}>{t.checking}</p>
        </div>
      </main>
    );
  }

  return (
    <main className={isAdmin ? "solstone-original-dashboard solstone-brand-dashboard" : "solstone-worker-dashboard solstone-brand-dashboard"} style={isAdmin ? mainStyle : {...mainStyle,padding:12}}>
      <div className="solstone-brand-banner" style={isAdmin ? { flexWrap: "wrap", gap: "12px 24px", marginBottom: 14, paddingRight: 48 } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/stone-boutique.svg" alt="Stone Boutique – Nocker &amp; Bernardi GmbH" width={400} height={93}/>
        {isAdmin && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "nowrap", minWidth: 0, maxWidth: "100%" }}>
            <h2 style={{ ...subtitleStyle, margin: 0, fontSize: "clamp(16px,1.4vw,21px)", fontWeight: 600, overflowWrap: "anywhere" }}>
              {t.welcome} {workerName}
            </h2>
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => changeLanguage(e.target.value as AppLanguage)}
              style={{
                width: 116,
                flexShrink: 0,
                height: 34,
                padding: "0 10px",
                background: "#111111",
                color: "#ffffff",
                border: "1px solid #f97316",
                borderRadius: 9,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                colorScheme: "dark",
              }}
            >
              <option value="de">Deutsch</option>
              <option value="ba">Bosanski</option>
              <option value="uz">Oʻzbekcha</option>
              <option value="cz">Čeština</option>
              <option value="en">English</option>
            </select>
          </div>
        )}
      </div>

      {!isAdmin && <AdminBroadcastNotice lang={lang as AppLanguage} />}
      {!isAdmin && (
        <h2 style={{ ...subtitleStyle, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 16, marginBottom: 8 }}>
          <span>{t.welcome} {workerName}</span>
          <select aria-label="Language" value={lang} onChange={e => changeLanguage(e.target.value as AppLanguage)} style={{width:80,height:34,background:"#111",color:"#fff",border:"1px solid #555",borderRadius:8}}>{(["de","ba","uz","cz","en"] as AppLanguage[]).map(code => <option key={code} value={code}>{code.toUpperCase()}</option>)}</select>
        </h2>
      )}

      <div className={isAdmin ? "solstone-original-menu solstone-brand-menu" : "solstone-worker-menu solstone-brand-menu"} style={isAdmin ? gridStyle : {...gridStyle, gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:6}}>
        <Link href="/baustellen" style={isAdmin ? buttonStyle : {...buttonStyle,gridColumn:"1 / -1",padding:18,fontSize:19,order:0}}>
          🏗️ {t.baustelle}
        </Link>

        <Link
          href="/kalendar"
          style={isAdmin ? (todayPlans.length > 0 ? alertButtonStyle : buttonStyle) : {...(todayPlans.length > 0 ? alertButtonStyle : buttonStyle),gridColumn:"1 / -1",padding:18,fontSize:19,order:1}}
        >
          📅 {t.calendar}
        </Link>

        {isAdmin && (
          <Link href="/rechnungspruefung" style={{...buttonStyle, background:"#0f766e"}}>
            🧾 Rechnungsprüfung
          </Link>
        )}

        {isAdmin && (
          <Link href="/ekonomija" style={{...buttonStyle, background:"#0f766e"}}>
            📊 {({de:"Wirtschaft",ba:"Ekonomija",uz:"Iqtisodiyot",cz:"Ekonomika",en:"Economy"} as Record<string,string>)[lang] || "Ekonomija"}
          </Link>
        )}

        <Link href="/pregled-sati" style={isAdmin ? buttonStyle : {...buttonStyle,order:2}}>
          ⏰ {t.hours}
        </Link>

        <Link
          href="/auta"
          style={isAdmin ? (carWarnings.length > 0 ? alertButtonStyle : buttonStyle) : {...buttonStyle,order:2}}
        >
          {isAdmin ? <>🚗 {t.cars}</> : assignedCars.length ? (
            <span style={{display:"grid",gap:3,minWidth:0,overflowWrap:"anywhere"}}>
              {assignedCars.map(car => <span key={car.id} style={{display:"grid",gap:2}}>
                <span>🚗 {car.name || t.car}</span>
                {car.plate && <small style={{fontSize:13,fontWeight:600}}>{car.plate}</small>}
              </span>)}
            </span>
          ) : <>🚗 {t.car}</>}

          {isAdmin && carWarnings.length > 0 && (
            <>
              <br />
              <small>{carWarnings.length} REG. WARNUNG</small>
            </>
          )}
        </Link>

        {isAdmin && (
          <Link href="/projekte/radnik" style={workerProjectButtonStyle}>
            👷 {t.workerProjects}
          </Link>
        )}

        {isAdmin && (
          <Link href="/projekte" style={adminProjectButtonStyle}>
            📂 {t.projects}
          </Link>
        )}

        {isAdmin && (
          <Link href="/mitarbeiter" style={employeeButtonStyle}>
            👥 {t.employees}
          </Link>
        )}

        {(isAdmin || messages.length > 0) && <Link
          href="/info"
          style={isAdmin ? (messages.length > 0 ? alertButtonStyle : buttonStyle) : {...alertButtonStyle,padding:7,fontSize:12,order:3}}
        >
          📢 {t.info}
          <br />
          <small>
            {messages.length} {t.message}
          </small>
        </Link>}

        <Link href="/private-notes" style={isAdmin ? buttonStyle : {...buttonStyle,padding:7,fontSize:12,order:3}}>
          📝 {t.privateNote}
        </Link>

        {isAdmin && (
          <Link href="/admin/ai-pitanja" style={aiQuestionsButtonStyle}>
            💬 {lang === "ba" ? "APP PITANJA" : lang === "de" ? "APP FRAGEN" : lang === "uz" ? "APP SAVOLLAR" : lang === "cz" ? "APP DOTAZY" : "APP QUESTIONS"}
          </Link>
        )}

        {isAdmin && (
          <Link href="/material" style={materialAdminButtonStyle}>
            🧱 {t.adminMaterial}
          </Link>
        )}

        <Link
          href="/material-orders"
          style={isAdmin ? (materialOrders.length > 0 ? alertButtonStyle : buttonStyle) : {...buttonStyle,padding:7,fontSize:12,order:3}}
        >
          🧱 {t.materialOrder}
          <br />
          {(isAdmin || materialOrders.length > 0) && <small>{materialOrders.length} {isAdmin ? "NEW" : ""}</small>}
        </Link>

        <button type="button" onClick={logout} style={isAdmin ? logoutButtonStyle : {...logoutButtonStyle,padding:7,fontSize:12,order:3}}>
          🚪 {t.logout}
        </button>
      </div>

      {messages.length > 0 && (
        <section className={isAdmin ? "solstone-original-info" : undefined} style={infoBoxStyle}>
          <h2 style={infoTitleStyle}>📢 {t.info}</h2>

          {messages.length === 0 ? <p className="solstone-info-empty">{t.noMessages}</p> : messages.map((message) => (
            <div key={message.id} style={messageStyle}>
              <div style={messageTopStyle}>
                <strong>{message.sender_name || "Admin"}</strong>

                <span>{formatDateTime(message.created_at)}</span>
              </div>

              <p style={messageTextStyle}>{infoMessageText(message,lang)}</p>
            </div>
          ))}
        </section>
      )}
      {isAdmin && <AdminDashboardExtras language={lang as AppLanguage} />}
      {!isAdmin && <WorkerDashboardSchedule />}
      {isAdmin && <AdminAiFloating />}
    </main>
  );
}

// ============================================================
// STYLES
// ===========================================================
const loadingPageStyle: CSSProperties = {
  minHeight: "100vh",
  background: "#000000",
  color: "#ffffff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px",
};

const loadingBoxStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  gap: "16px",
  background: "#111111",
  border: "1px solid #333333",
  borderRadius: "18px",
  padding: "30px",
};

const loadingCircleStyle: CSSProperties = {
  width: "64px",
  height: "64px",
  borderRadius: "50%",
  background: "#f97316",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontSize: "30px",
};

const loadingTextStyle: CSSProperties = {
  color: "#ffffff",
  fontSize: "18px",
  fontWeight: "bold",
  margin: 0,
};

const mainStyle: CSSProperties = {
  background: "#000000",
  minHeight: "100vh",
  color: "#ffffff",
  padding: "20px",
};

const titleStyle: CSSProperties = {
  fontSize: "38px",
  marginBottom: "6px",
  color: "#f97316",
};

const subtitleStyle: CSSProperties = {
  marginTop: 0,
  marginBottom: "14px",
  color: "#cccccc",
};

const gridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
  gap: "10px",
};

const buttonStyle: CSSProperties = {
  background: "#2563eb",
  color: "#ffffff",
  textDecoration: "none",
  padding: "14px",
  borderRadius: "13px",
  textAlign: "center",
  fontSize: "15px",
  fontWeight: "bold",
  border: "none",
  cursor: "pointer",
};

const workerProjectButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#16a34a",
};

const adminProjectButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#f97316",
};

const employeeButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#0891b2",
};

const aiQuestionsButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#7c3aed",
};

const materialAdminButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#7c3aed",
};

const alertButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#dc2626",
};

const logoutButtonStyle: CSSProperties = {
  ...buttonStyle,
  background: "#dc2626",
};

const infoBoxStyle: CSSProperties = {
  marginTop: "24px",
  background: "#111111",
  border: "1px solid #333333",
  borderRadius: "16px",
  padding: "18px",
};

const infoTitleStyle: CSSProperties = {
  color: "#f97316",
  fontSize: "23px",
  marginTop: 0,
  marginBottom: "14px",
};

const emptyMessageStyle: CSSProperties = {
  color: "#aaaaaa",
  fontSize: "16px",
};

const messageStyle: CSSProperties = {
  background: "#000000",
  border: "1px solid #333333",
  borderRadius: "13px",
  padding: "14px",
  marginBottom: "12px",
};

const messageTopStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: "12px",
  color: "#f97316",
  marginBottom: "8px",
  flexWrap: "wrap",
};

const messageTextStyle: CSSProperties = {
  fontSize: "16px",
  whiteSpace: "pre-wrap",
  margin: 0,
};