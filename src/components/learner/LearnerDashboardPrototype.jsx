"use client";
/* Prototype du tableau de bord apprenant (étape 2) — données d'exemple. À brancher sur Supabase en phase 5 ; non routé pour l'instant. */
/**
 * ACADÉMIE AL-BAYAN — أكاديمية البيان
 * Étape 2 : Espace Apprenant — Tableau de bord
 * Stack : React 18 · Tailwind CSS 3 · lucide-react  (même charte que la page d'accueil)
 */
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, ArrowUpRight, Award, Bell, BookOpen, BookOpenText, CalendarDays, Check, ChevronRight,
  ClipboardCheck, Clock, CreditCard, Download, FileText, GraduationCap, Headphones, Home, Landmark,
  Library, LogOut, Mail, MessageSquare, Mic, PlayCircle, ScrollText, Search, Sparkles, User, Video, X,
} from "lucide-react";

/* ───────────────────────────── Sample data (à brancher sur l'API) ───────────────────────────── */

const COURSE_ICON = { ar: ScrollText, qu: BookOpen, sc: Landmark };
const COURSE_GLYPH = { ar: "ض", qu: "ق", sc: "ع" };
const PROGRESS = [
  { id: "ar", pct: 64, mod: [7, 11], f: "1/1" },
  { id: "qu", pct: 42, mod: [5, 12], f: "1/2" },
  { id: "sc", pct: 80, mod: [8, 10], f: "5–10" },
];
// d = jours à partir d'aujourd'hui
const SESSIONS = [
  { d: 0, h: 18, m: 30, dur: 60, c: "qu", f: "1/2", k: 0 },
  { d: 1, h: 19, m: 0, dur: 60, c: "ar", f: "1/1", k: 1 },
  { d: 2, h: 20, m: 0, dur: 75, c: "sc", f: "5–10", k: 2 },
  { d: 3, h: 18, m: 30, dur: 60, c: "qu", f: "1/2", k: 3 },
  { d: 4, h: 19, m: 0, dur: 60, c: "ar", f: "1/1", k: 4 },
  { d: 6, h: 10, m: 0, dur: 90, c: "sc", f: "5–10", k: 5 },
  { d: 7, h: 18, m: 30, dur: 60, c: "qu", f: "1/2", k: 3 },
];
const TEACHER = { ar: 0, qu: 1, sc: 2 };
const MATERIALS = [
  { type: "pdf", c: "ar", k: 0, size: "1,2 Mo", isNew: true },
  { type: "audio", c: "qu", k: 1, size: "14 min", isNew: true },
  { type: "video", c: "sc", k: 2, size: "52 min" },
  { type: "pdf", c: "qu", k: 3, size: "640 Ko" },
  { type: "pdf", c: "ar", k: 4, size: "84 p." },
];
const CERTS = [
  { c: "ar", lvl: 0, date: "2026-06-28" },
  { c: "qu", lvl: 1, date: "2026-03-15" },
  { c: "sc", lvl: 2, pct: 80 },
];
const ATTENDANCE = [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1];
const MINBAR_DATE = new Date("2027-01-09T19:00:00Z");
const EXAM_DATE = new Date("2026-12-22T18:00:00Z");

/* ───────────────────────────── i18n ───────────────────────────── */

const D = {
  fr: {
    dir: "ltr", locale: "fr-FR", brand: "Académie Al-Bayan",
    nav: { dashboard: "Tableau de bord", courses: "Mes cours", schedule: "Emploi du temps", materials: "Supports", exams: "Évaluations", certs: "Attestations", library: "Bibliothèque", minbar: "Al-Minbar", messages: "Messagerie", payments: "Paiements", profile: "Profil", logout: "Déconnexion", space: "Espace apprenant", learn: "Apprendre", resources: "Ressources", account: "Compte" },
    user: "Fatou Sow", greet: "As-salāmu ʿalaykum,", first: "Fatou", sub: "Voici où vous en êtes aujourd'hui.", sample: "Données d'exemple", search: "Rechercher un cours, un support…",
    courses: { ar: ["Langue arabe", "Fondamental"], qu: ["Coran — Tajwid", "Niveau 2"], sc: ["Sciences islamiques", "Initiation"] },
    teachers: ["Oustaz Ibrahima Ndiaye", "Oustaza Aïcha Diop", "Oustaz Moustapha Sall"],
    topics: ["Règles du nūn sākin et du tanwīn", "La phrase nominale", "Fiqh de la prière (2)", "Révision : sourate Al-Mulk", "Le duel et le pluriel", "Sīra : l'Hégire"],
    formats: { "1/1": "Individuel", "1/2": "Binôme", "5–10": "Collectif" },
    next: { title: "Prochain cours", startsIn: "Commence dans", live: "En cours maintenant", join: "Rejoindre la classe virtuelle", soon: "Accès ouvert 10 min avant le début", with: "avec", prepare: "Préparer la séance", today: "Aujourd'hui", tomorrow: "Demain", u: ["j", "h", "min", "s"] },
    stats: [["Assiduité", "92 %", "11 séances sur 12"], ["Heures ce mois", "14 h", "sur 16 h prévues"], ["Moyenne", "16,8", "/20 aux évaluations"], ["Attestations", "2", "obtenues"]],
    progress: { title: "Ma progression", level: "Niveau", modules: "modules", cont: "Continuer" },
    hifz: { title: "Mémorisation", juz: "Juz' ʿAmma", of: "sourates sur", next: "Prochaine sourate", nextName: "At-Ṭāriq · 86", legend: ["Mémorisée", "En cours", "À venir"], surah: "Sourate" },
    agenda: { title: "Ma semaine", all: "Tous", empty: "Aucun cours ce jour-là — profitez-en pour réviser.", full: "Emploi du temps complet", min: "min" },
    mat: { title: "Supports récents", filters: ["Tous", "PDF", "Audios", "Vidéos"], isNew: "Nouveau", open: "Ouvrir", all: "Tous les supports", items: ["Fiche — la phrase nominale", "Récitation modèle — sourate Al-Mulk", "Replay — Fiqh de la prière (1)", "Tableau des règles du tajwid", "Manuel du niveau Fondamental — ch. 7"] },
    exams: { title: "Évaluations", upcoming: "Prochain examen", exam: "Examen de fin de niveau — Langue arabe", results: "Derniers résultats", items: [["Quiz — nūn sākin et tanwīn", "17/20"], ["Contrôle — la phrase nominale", "15,5/20"], ["Questionnaire Al-Minbar — novembre", "9/10"]] },
    certs: { title: "Mes attestations", obtained: "Obtenue le", progress: "En cours", preview: "Voir l'attestation", remaining: "à terminer", lvls: ["Initiation", "Niveau 1", "Initiation"] },
    cert: { heading: "Attestation de réussite", certifies: "L'Académie Al-Bayan atteste que", done: "a suivi avec succès le niveau", in: "en", on: "Fait le", dir: "La direction pédagogique", ref: "L'enseignant référent", download: "Télécharger le PDF", close: "Fermer", notice: "Le téléchargement sera disponible après l'intégration back-end.", no: "N°" },
    notif: { title: "Notifications", markAll: "Tout marquer comme lu", items: ["Rappel : cours de Tajwid aujourd'hui à 18:30", "Oustaza Aïcha Diop a déposé un nouvel audio", "Reçu disponible — abonnement de décembre", "Al-Minbar : conférence du 9 janvier, inscriptions ouvertes"], times: ["il y a 2 h", "hier", "3 déc.", "1 déc."] },
    subs: { title: "Mon abonnement", plan: "Formule trimestrielle", active: "Active jusqu'au", receipts: "Factures & reçus" },
    att: { title: "Présences", present: "Présent", absent: "Absence justifiée", last: "12 dernières séances" },
    minbar: { title: "Al-Minbar", topic: "Le savoir, une lumière qui se transmet", in: "dans", days: "jours", reg: "Je m'inscris", done: "Inscrit·e" },
    toast: "Cet écran sera conçu à l'étape suivante.",
    short: { dashboard: "Accueil", schedule: "Agenda", certs: "Attestations" },
  },
  ar: {
    dir: "rtl", locale: "ar-u-nu-latn", brand: "أكاديمية البيان",
    nav: { dashboard: "لوحة القيادة", courses: "دروسي", schedule: "الجدول الزمني", materials: "الوسائل", exams: "التقييمات", certs: "الشهادات", library: "المكتبة", minbar: "المنبر", messages: "الرسائل", payments: "المدفوعات", profile: "الملف الشخصي", logout: "تسجيل الخروج", space: "فضاء المتعلّم", learn: "التعلّم", resources: "الموارد", account: "الحساب" },
    user: "فاتو سو", greet: "السلام عليكم،", first: "فاتو", sub: "هذا ما وصلتِ إليه اليوم.", sample: "بيانات توضيحية", search: "ابحث عن درس أو وسيلة…",
    courses: { ar: ["اللغة العربية", "أساسي"], qu: ["القرآن — التجويد", "المستوى الثاني"], sc: ["العلوم الإسلامية", "تمهيدي"] },
    teachers: ["الأستاذ إبراهيما انجاي", "الأستاذة عائشة جوب", "الأستاذ مصطفى سال"],
    topics: ["أحكام النون الساكنة والتنوين", "الجملة الاسمية", "فقه الصلاة (2)", "مراجعة: سورة الملك", "المثنّى والجمع", "السيرة: الهجرة"],
    formats: { "1/1": "فردي", "1/2": "ثنائي", "5–10": "جماعي" },
    next: { title: "الدرس القادم", startsIn: "يبدأ بعد", live: "جارٍ الآن", join: "الدخول إلى القسم الافتراضي", soon: "يُفتح الدخول قبل البداية بعشر دقائق", with: "مع", prepare: "التحضير للحصّة", today: "اليوم", tomorrow: "غدًا", u: ["ي", "س", "د", "ث"] },
    stats: [["المواظبة", "92 %", "11 حصّة من 12"], ["ساعات هذا الشهر", "14 س", "من 16 س مقرّرة"], ["المعدّل", "16,8", "/20 في التقييمات"], ["الشهادات", "2", "تم الحصول عليها"]],
    progress: { title: "تقدّمي", level: "المستوى", modules: "وحدات", cont: "متابعة" },
    hifz: { title: "الحفظ", juz: "جزء عمّ", of: "سورة من", next: "السورة القادمة", nextName: "الطارق · 86", legend: ["محفوظة", "قيد الحفظ", "قادمة"], surah: "سورة" },
    agenda: { title: "أسبوعي", all: "الكل", empty: "لا دروس في هذا اليوم — فرصة للمراجعة.", full: "الجدول الكامل", min: "د" },
    mat: { title: "أحدث الوسائل", filters: ["الكل", "PDF", "صوتيات", "فيديوهات"], isNew: "جديد", open: "فتح", all: "كل الوسائل", items: ["بطاقة — الجملة الاسمية", "تلاوة نموذجية — سورة الملك", "تسجيل — فقه الصلاة (1)", "جدول أحكام التجويد", "كتاب المستوى الأساسي — الفصل 7"] },
    exams: { title: "التقييمات", upcoming: "الامتحان القادم", exam: "امتحان نهاية المستوى — اللغة العربية", results: "آخر النتائج", items: [["اختبار قصير — النون الساكنة والتنوين", "17/20"], ["فرض — الجملة الاسمية", "15,5/20"], ["استبيان المنبر — نوفمبر", "9/10"]] },
    certs: { title: "شهاداتي", obtained: "بتاريخ", progress: "قيد الإنجاز", preview: "عرض الشهادة", remaining: "متبقٍّ", lvls: ["تمهيدي", "المستوى الأول", "تمهيدي"] },
    cert: { heading: "شهادة نجاح", certifies: "تشهد أكاديمية البيان أنّ", done: "قد أتمّت بنجاح مستوى", in: "في", on: "حُرّرت بتاريخ", dir: "الإدارة التربوية", ref: "الأستاذ المرجعي", download: "تحميل PDF", close: "إغلاق", notice: "سيُتاح التحميل بعد ربط الواجهة الخلفية.", no: "رقم" },
    notif: { title: "الإشعارات", markAll: "تعليم الكل كمقروء", items: ["تذكير: درس التجويد اليوم على الساعة 18:30", "أودعت الأستاذة عائشة جوب تسجيلًا صوتيًا جديدًا", "إيصال متاح — اشتراك ديسمبر", "المنبر: محاضرة 9 يناير، التسجيل مفتوح"], times: ["منذ ساعتين", "أمس", "3 ديسمبر", "1 ديسمبر"] },
    subs: { title: "اشتراكي", plan: "الاشتراك الفصلي", active: "ساري حتى", receipts: "الفواتير والإيصالات" },
    att: { title: "الحضور", present: "حاضر", absent: "غياب مبرَّر", last: "آخر 12 حصّة" },
    minbar: { title: "المنبر", topic: "العلم نورٌ يُتوارَث", in: "بعد", days: "يومًا", reg: "سجّلني", done: "تم التسجيل" },
    toast: "ستُصمَّم هذه الشاشة في المرحلة القادمة.",
    short: { dashboard: "الرئيسية", schedule: "الجدول", profile: "ملفي" },
  },
  en: {
    dir: "ltr", locale: "en-GB", brand: "Al-Bayan Academy",
    nav: { dashboard: "Dashboard", courses: "My courses", schedule: "Timetable", materials: "Materials", exams: "Assessments", certs: "Certificates", library: "Library", minbar: "Al-Minbar", messages: "Messages", payments: "Payments", profile: "Profile", logout: "Sign out", space: "Learner space", learn: "Learn", resources: "Resources", account: "Account" },
    user: "Fatou Sow", greet: "As-salāmu ʿalaykum,", first: "Fatou", sub: "Here is where you stand today.", sample: "Sample data", search: "Search a course or material…",
    courses: { ar: ["Arabic language", "Foundation"], qu: ["Qur'an — Tajwid", "Level 2"], sc: ["Islamic sciences", "Starter"] },
    teachers: ["Oustaz Ibrahima Ndiaye", "Oustaza Aïcha Diop", "Oustaz Moustapha Sall"],
    topics: ["Rules of nūn sākin and tanwīn", "The nominal sentence", "Fiqh of prayer (2)", "Revision: Surat al-Mulk", "Dual and plural", "Sīra: the Hijra"],
    formats: { "1/1": "One-to-one", "1/2": "Pair", "5–10": "Group" },
    next: { title: "Next lesson", startsIn: "Starts in", live: "In progress now", join: "Join the virtual classroom", soon: "Access opens 10 min before start", with: "with", prepare: "Prepare the session", today: "Today", tomorrow: "Tomorrow", u: ["d", "h", "min", "s"] },
    stats: [["Attendance", "92 %", "11 of 12 sessions"], ["Hours this month", "14 h", "of 16 h planned"], ["Average", "16.8", "/20 in assessments"], ["Certificates", "2", "earned"]],
    progress: { title: "My progress", level: "Level", modules: "modules", cont: "Continue" },
    hifz: { title: "Memorisation", juz: "Juz' ʿAmma", of: "surahs of", next: "Next surah", nextName: "At-Ṭāriq · 86", legend: ["Memorised", "In progress", "Upcoming"], surah: "Surah" },
    agenda: { title: "My week", all: "All", empty: "No lessons that day — a good time to revise.", full: "Full timetable", min: "min" },
    mat: { title: "Recent materials", filters: ["All", "PDF", "Audio", "Video"], isNew: "New", open: "Open", all: "All materials", items: ["Sheet — the nominal sentence", "Model recitation — Surat al-Mulk", "Replay — Fiqh of prayer (1)", "Tajwid rules chart", "Foundation level textbook — ch. 7"] },
    exams: { title: "Assessments", upcoming: "Next exam", exam: "End-of-level exam — Arabic language", results: "Latest results", items: [["Quiz — nūn sākin and tanwīn", "17/20"], ["Test — the nominal sentence", "15.5/20"], ["Al-Minbar questionnaire — November", "9/10"]] },
    certs: { title: "My certificates", obtained: "Earned on", progress: "In progress", preview: "View certificate", remaining: "to go", lvls: ["Starter", "Level 1", "Starter"] },
    cert: { heading: "Certificate of achievement", certifies: "Al-Bayan Academy certifies that", done: "has successfully completed the level", in: "in", on: "Issued on", dir: "Academic direction", ref: "Lead teacher", download: "Download PDF", close: "Close", notice: "Download will be available after back-end integration.", no: "No." },
    notif: { title: "Notifications", markAll: "Mark all as read", items: ["Reminder: Tajwid lesson today at 18:30", "Oustaza Aïcha Diop uploaded a new audio", "Receipt available — December subscription", "Al-Minbar: 9 January lecture, registration open"], times: ["2 h ago", "yesterday", "3 Dec", "1 Dec"] },
    subs: { title: "My subscription", plan: "Quarterly plan", active: "Active until", receipts: "Invoices & receipts" },
    att: { title: "Attendance", present: "Present", absent: "Excused absence", last: "Last 12 sessions" },
    minbar: { title: "Al-Minbar", topic: "Knowledge, a light passed on", in: "in", days: "days", reg: "Register me", done: "Registered" },
    toast: "This screen will be designed in the next step.",
    short: { dashboard: "Home", schedule: "Timetable" },
  },
};

const LANGS = [{ code: "fr", label: "FR", name: "Français" }, { code: "ar", label: "ع", name: "العربية" }, { code: "en", label: "EN", name: "English" }];
const FORMAT_DOT = { "1/1": "bg-gold", "1/2": "bg-emerald-300", "5–10": "bg-emerald" };
const SEATS = { "1/1": 1, "1/2": 2, "5–10": 6 };
const Flip = "rtl:-scale-x-100";

/* ───────────────────────────── Ornaments & primitives ───────────────────────────── */

function Khatam({ className = "", sw = 1 }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth={sw} aria-hidden="true">
      <rect x="11" y="11" width="26" height="26" />
      <rect x="11" y="11" width="26" height="26" transform="rotate(45 24 24)" />
      <circle cx="24" cy="24" r="6.5" />
      <circle cx="24" cy="24" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ArchLine({ className = "", inset = 12 }) {
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true" className={`pointer-events-none absolute ${className}`} style={{ inset, width: `calc(100% - ${inset * 2}px)`, height: `calc(100% - ${inset * 2}px)` }}>
      <path d="M1 399V152C1 74 68 24 150 2C232 24 299 74 299 152V399" fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Progress drawn along a pointed arch — the signature gauge of the platform */
function ArchGauge({ pct, size = 92, dark = false }) {
  const [v, setV] = useState(0);
  useEffect(() => { const id = requestAnimationFrame(() => setV(pct)); return () => cancelAnimationFrame(id); }, [pct]);
  const d = "M8 112V54C8 30 28 13 50 4C72 13 92 30 92 54V112";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size * 1.16 }}>
      <svg viewBox="0 0 100 116" className="h-full w-full" aria-hidden="true">
        <path d={d} fill="none" stroke={dark ? "rgba(246,240,229,.15)" : "rgba(120,138,132,.28)"} strokeWidth="5" strokeLinecap="round" />
        <path d={d} pathLength="100" fill="none" stroke={dark ? "#A7B4AF" : "#0D4A3E"} strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${v} 100`} style={{ transition: "stroke-dasharray 1.4s cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <span className={`absolute inset-x-0 bottom-[18%] text-center font-display text-[1.35rem] ${dark ? "text-parchment" : "text-ink"}`} dir="ltr">{pct}<span className="text-[.75rem] text-gold-600">%</span></span>
    </div>
  );
}

function Card({ className = "", children, ...rest }) {
  return <section className={`relative rounded-[22px] bg-parchment p-5 hairline sm:p-6 ${className}`} {...rest}>{children}</section>;
}

function CardHead({ icon: Icon, title, action, onAction, light }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className={`flex items-center gap-2.5 font-display text-[1.25rem] ${light ? "text-parchment" : "text-ink"}`}>
        {Icon ? <Icon className="h-[18px] w-[18px] text-gold-600" /> : <Khatam className="h-4 w-4 text-gold-600" sw={1.5} />}
        {title}
      </h2>
      {action && (
        <button onClick={onAction} className={`ink-link flex items-center gap-1 whitespace-nowrap text-[.82rem] font-medium ${light ? "text-gold-300" : "text-emerald"}`}>
          {action} <ChevronRight className={`h-3.5 w-3.5 ${Flip}`} />
        </button>
      )}
    </div>
  );
}

function FormatBadge({ f, t, dark }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[.74rem] font-medium ${dark ? "bg-parchment/10 text-gold-300" : "bg-parchment-100 text-ink-600 hairline"}`}>
      <span className="flex gap-[3px]">{Array.from({ length: Math.min(SEATS[f], 4) }).map((_, i) => <i key={i} className={`h-1.5 w-1.5 rounded-full ${FORMAT_DOT[f]}`} />)}</span>
      {t.formats[f]} <span dir="ltr" className="opacity-70">{f}</span>
    </span>
  );
}

function LangSwitch({ lang, setLang }) {
  const idx = LANGS.findIndex((l) => l.code === lang);
  return (
    <div role="radiogroup" aria-label="Langue / اللغة / Language" className="relative flex rounded-full bg-parchment-100 p-1 hairline">
      <span aria-hidden="true" className="absolute bottom-1 top-1 rounded-full bg-emerald shadow-leaf transition-[inset-inline-start] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ width: "calc((100% - 8px) / 3)", insetInlineStart: `calc(4px + ${idx} * (100% - 8px) / 3)` }} />
      {LANGS.map((l) => (
        <button key={l.code} role="radio" aria-checked={lang === l.code} title={l.name} onClick={() => setLang(l.code)}
          className={`relative z-10 h-8 w-9 rounded-full text-[.78rem] font-semibold transition-colors duration-300 sm:w-10 ${l.code === "ar" ? "font-amiri text-[1.05rem]" : ""} ${lang === l.code ? "text-parchment" : "text-ink-600 hover:text-emerald"}`}>
          {l.label}
        </button>
      ))}
    </div>
  );
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

/* ───────────────────────────── Sidebar & top bar ───────────────────────────── */

const NAV_GROUPS = [
  ["learn", [["dashboard", Home], ["courses", GraduationCap], ["schedule", CalendarDays], ["materials", FileText], ["exams", ClipboardCheck], ["certs", Award]]],
  ["resources", [["library", Library], ["minbar", Mic], ["messages", MessageSquare, 2]]],
  ["account", [["payments", CreditCard], ["profile", User]]],
];

function Sidebar({ t, active, go }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col overflow-y-auto bg-emerald-900 text-parchment lg:flex">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.06]" />
      <div className="relative flex items-center gap-3 px-6 pb-6 pt-7">
        <span className="arch-sm grid h-11 w-10 place-items-center bg-parchment/10"><Khatam className="h-6 w-6 text-gold" sw={1.4} /></span>
        <span className="leading-none">
          <span className="block whitespace-nowrap font-amiri text-[1.3rem] text-gold-300">أكاديمية البيان</span>
          <span className="mt-1 block text-[.78rem] text-parchment/55">{t.nav.space}</span>
        </span>
      </div>
      <nav className="relative flex-1 px-4">
        {NAV_GROUPS.map(([g, items]) => (
          <div key={g} className="mb-5">
            <p className="mb-2 px-3 text-[.74rem] text-parchment/40">{t.nav[g]}</p>
            <ul className="space-y-0.5">
              {items.map(([k, Icon, badge]) => {
                const on = active === k;
                return (
                  <li key={k}>
                    <button onClick={() => go(k)} aria-current={on ? "page" : undefined}
                      className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-[.9rem] transition-all duration-300 ${on ? "bg-parchment/[.08] text-parchment" : "text-parchment/65 hover:bg-parchment/[.04] hover:text-parchment"}`}>
                      {on && <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-gold" />}
                      <Icon className={`h-[18px] w-[18px] ${on ? "text-gold" : "text-parchment/50 group-hover:text-gold-300"}`} />
                      <span className="flex-1">{t.nav[k]}</span>
                      {badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[.7rem] font-semibold text-ink">{badge}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="relative m-4 rounded-2xl bg-parchment/[.05] p-4 hairline">
        <div className="flex items-center gap-3">
          <span className="arch-sm grid h-11 w-10 place-items-center bg-gold font-amiri text-[1.3rem] text-ink">ف</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[.9rem] font-medium">{t.user}</span>
            <span className="block text-[.75rem] text-parchment/50">{t.subs.plan}</span>
          </span>
          <button onClick={() => go("logout")} title={t.nav.logout} className="grid h-9 w-9 place-items-center rounded-full text-parchment/60 hover:bg-parchment/10 hover:text-gold-300"><LogOut className={`h-4 w-4 ${Flip}`} /></button>
        </div>
      </div>
    </aside>
  );
}

function TopBar({ t, lang, setLang, notifs, setNotifs, go }) {
  const [open, setOpen] = useState(false);
  const unread = notifs.filter((n) => !n).length;
  useEffect(() => {
    const k = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  const icons = [Bell, Headphones, CreditCard, Mic];
  return (
    <header className="sticky top-0 z-30 bg-parchment/85 backdrop-blur-md hairline-b">
      <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <span className="arch-sm grid h-10 w-9 place-items-center bg-emerald lg:hidden"><Khatam className="h-5 w-5 text-gold" sw={1.4} /></span>
        <label className="hidden max-w-[380px] flex-1 items-center gap-2.5 rounded-full bg-parchment-100 px-4 py-2.5 hairline focus-within:border-gold md:flex">
          <Search className="h-4 w-4 text-gold-600" />
          <input id="dash-search" className="w-full bg-transparent text-[16px] outline-none placeholder:text-ink-400 md:text-[.9rem]" placeholder={t.search} />
        </label>
        <div className="ms-auto flex items-center gap-2 sm:gap-3">
          <LangSwitch lang={lang} setLang={setLang} />
          <div className="relative">
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={t.notif.title} className="relative grid h-10 w-10 place-items-center rounded-full text-emerald hairline hover:bg-emerald/5">
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 && <span className="absolute -end-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[.68rem] font-semibold text-ink ring-2 ring-parchment">{unread}</span>}
            </button>
            {open && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
                <div className="absolute end-0 top-12 z-20 w-[min(360px,calc(100vw-32px))] animate-fadeUp overflow-hidden rounded-2xl bg-parchment shadow-2xl hairline">
                  <div className="flex items-center justify-between p-4 hairline-b">
                    <p className="font-display text-[1.1rem]">{t.notif.title}</p>
                    <button onClick={() => setNotifs(notifs.map(() => true))} className="text-[.78rem] font-medium text-emerald hover:underline">{t.notif.markAll}</button>
                  </div>
                  <ul>
                    {t.notif.items.map((n, i) => {
                      const Icon = icons[i];
                      return (
                        <li key={i}>
                          <button onClick={() => setNotifs(notifs.map((r, j) => (j === i ? true : r)))} className={`flex w-full gap-3 p-4 text-start transition-colors hover:bg-parchment-100 ${notifs[i] ? "" : "bg-gold/[.06]"}`}>
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald/[.07] text-emerald"><Icon className="h-4 w-4" /></span>
                            <span className="flex-1">
                              <span className="block text-[.86rem] leading-snug text-ink">{n}</span>
                              <span className="mt-1 block text-[.74rem] text-ink-400">{t.notif.times[i]}</span>
                            </span>
                            {!notifs[i] && <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold" />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </>
            )}
          </div>
          <button onClick={() => go("messages")} aria-label={t.nav.messages} className="hidden h-10 w-10 place-items-center rounded-full text-emerald hairline hover:bg-emerald/5 sm:grid"><Mail className="h-[18px] w-[18px]" /></button>
          <span className="arch-sm grid h-10 w-9 place-items-center bg-gold font-amiri text-[1.15rem] text-ink lg:hidden">ف</span>
        </div>
      </div>
    </header>
  );
}

function BottomNav({ t, active, go }) {
  const items = [["dashboard", Home], ["schedule", CalendarDays], ["materials", FileText], ["certs", Award], ["profile", User]];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 bg-emerald-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map(([k, Icon]) => (
          <li key={k}>
            <button onClick={() => go(k)} className={`relative flex w-full flex-col items-center gap-1 py-2.5 text-[.68rem] ${active === k ? "text-gold-300" : "text-parchment/60"}`}>
              {active === k && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-gold" />}
              <Icon className="h-5 w-5" />
              <span className="max-w-full truncate px-1">{t.short[k] || t.nav[k]}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ───────────────────────────── Dashboard widgets ───────────────────────────── */

function Welcome({ t, now }) {
  const greg = new Intl.DateTimeFormat(t.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  let hijri = "";
  try { hijri = new Intl.DateTimeFormat(t.locale, { calendar: "islamic-umalqura", day: "numeric", month: "long", year: "numeric" }).format(now); } catch (e) {}
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[.88rem] text-gold-600">{greg}{hijri && <span className="text-ink-400"> · <span className="font-amiri text-[1rem]">{hijri}</span></span>}</p>
        <h1 className="mt-1 font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-tight text-ink">
          {t.greet} <span className="italic text-emerald">{t.first}</span>
        </h1>
        <p className="mt-1 text-ink-600">{t.sub}</p>
      </div>
      <span className="text-[.78rem] italic text-ink-400">{t.sample}</span>
    </div>
  );
}

function NextLesson({ t, next, now, go }) {
  if (!next) return null;
  const ms = next.start - now;
  const live = ms <= 0;
  const open = ms <= 10 * 60 * 1000;
  const parts = [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60];
  const dayDiff = Math.round((startOfDay(next.start) - startOfDay(now)) / 864e5);
  const dayLabel = dayDiff === 0 ? t.next.today : dayDiff === 1 ? t.next.tomorrow : new Intl.DateTimeFormat(t.locale, { weekday: "long" }).format(next.start);
  const time = new Intl.DateTimeFormat(t.locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(next.start);
  const [cName, cLvl] = t.courses[next.c];
  return (
    <section className="relative overflow-hidden rounded-[26px] bg-emerald p-6 text-parchment shadow-leaf sm:p-7">
      <span className="frame-gold" />
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.11]" />
      <div className="pointer-events-none absolute -end-16 -top-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />
      <span className="pointer-events-none absolute -bottom-10 end-4 font-amiri text-[11rem] leading-none text-gold/[.12]">{COURSE_GLYPH[next.c]}</span>

      <div className="relative grid gap-6 sm:grid-cols-[1fr_auto]">
        <div>
          <p className="flex items-center gap-2 text-[.85rem] text-gold-300">
            {live ? <span className="relative flex h-2.5 w-2.5"><span className="absolute inset-0 animate-ping rounded-full bg-gold" /><span className="relative h-2.5 w-2.5 rounded-full bg-gold" /></span> : <Sparkles className="h-4 w-4" />}
            {live ? t.next.live : t.next.title}
          </p>
          <h2 className="mt-3 font-display text-[clamp(1.5rem,2.6vw,2.1rem)] leading-tight">{t.topics[next.k]}</h2>
          <p className="mt-2 text-parchment/70">{cName} · {cLvl}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <FormatBadge f={next.f} t={t} dark />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-parchment/10 px-2.5 py-1 text-[.74rem] text-parchment/85"><CalendarDays className="h-3.5 w-3.5 text-gold-300" />{dayLabel} · {time}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-parchment/10 px-2.5 py-1 text-[.74rem] text-parchment/85"><Clock className="h-3.5 w-3.5 text-gold-300" /><span dir="ltr">{next.dur}</span> {t.agenda.min}</span>
          </div>
          <p className="mt-4 flex items-center gap-2 text-[.88rem] text-parchment/75"><User className="h-4 w-4 text-gold-300" />{t.next.with} {t.teachers[TEACHER[next.c]]}</p>
        </div>

        {!live && (
          <div className="self-start">
            <p className="mb-2 text-[.78rem] text-parchment/60">{t.next.startsIn}</p>
            <div className="grid grid-cols-4 gap-1.5" dir="ltr">
              {parts.map((v, i) => (
                <div key={i} className="w-[58px] rounded-xl bg-parchment/[.07] py-2.5 text-center hairline">
                  <span className="block font-display text-[1.4rem] tabular-nums leading-none">{String(v).padStart(2, "0")}</span>
                  <span className="mt-1 block text-[.68rem] text-parchment/55">{t.next.u[i]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="relative mt-6 flex flex-wrap items-center gap-3 pt-5 hairline-t">
        <button onClick={() => go(open ? "join" : "soon")} aria-disabled={!open}
          className={`group flex items-center gap-2.5 rounded-full px-5 py-3 font-medium transition-all ${open ? "bg-gold text-ink hover:bg-gold-300" : "cursor-not-allowed bg-parchment/10 text-parchment/60"}`}>
          <Video className="h-4 w-4" />{t.next.join}
        </button>
        <button onClick={() => go("materials")} className="flex items-center gap-2 rounded-full px-5 py-3 font-medium text-gold-300 ring-1 ring-gold/40 hover:bg-parchment/5">
          <BookOpenText className="h-4 w-4" />{t.next.prepare}
        </button>
        {!open && <span className="text-[.78rem] text-parchment/50">{t.next.soon}</span>}
      </div>
    </section>
  );
}

function Stats({ t }) {
  const icons = [Check, Clock, ClipboardCheck, Award];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-gold/25">
      {t.stats.map(([label, value, hint], i) => {
        const Icon = icons[i];
        return (
          <div key={label} className="group bg-parchment p-5 transition-colors hover:bg-parchment-100">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald/[.07] text-emerald transition-colors group-hover:bg-emerald group-hover:text-gold-300"><Icon className="h-4 w-4" /></span>
            <p className="mt-4 text-[.8rem] text-ink-400">{label}</p>
            <p className="mt-0.5 font-display text-[1.9rem] leading-tight text-ink" dir="ltr" style={{ textAlign: "start" }}>{value}</p>
            <p className="text-[.78rem] text-ink-400">{hint}</p>
          </div>
        );
      })}
    </div>
  );
}

function Progress({ t, go }) {
  return (
    <Card>
      <CardHead title={t.progress.title} action={t.nav.courses} onAction={() => go("courses")} />
      <ul className="space-y-3">
        {PROGRESS.map((p) => {
          const Icon = COURSE_ICON[p.id];
          const [name, lvl] = t.courses[p.id];
          return (
            <li key={p.id} className="group flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-parchment-100 sm:gap-5">
              <ArchGauge pct={p.pct} size={64} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-display text-[1.12rem] text-ink"><Icon className="h-4 w-4 shrink-0 text-gold-600" /><span className="truncate">{name}</span></p>
                <p className="mt-0.5 text-[.82rem] text-ink-400">{lvl} · <span dir="ltr">{p.mod[0]}/{p.mod[1]}</span> {t.progress.modules}</p>
                <div className="mt-2.5 flex gap-1" aria-hidden="true">
                  {Array.from({ length: p.mod[1] }).map((_, i) => <i key={i} className={`h-1 flex-1 rounded-full ${i < p.mod[0] ? "bg-emerald" : i === p.mod[0] ? "bg-gold" : "bg-gold/25"}`} />)}
                </div>
              </div>
              <div className="hidden flex-col items-end gap-2 sm:flex">
                <FormatBadge f={p.f} t={t} />
                <button onClick={() => go("courses")} className="flex items-center gap-1 text-[.82rem] font-medium text-emerald opacity-70 transition-opacity group-hover:opacity-100">{t.progress.cont}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Hifz({ t }) {
  const surahs = Array.from({ length: 37 }, (_, i) => 78 + i);
  const done = surahs.filter((n) => n >= 87).length;
  return (
    <Card className="overflow-hidden">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.05]" />
      <CardHead title={t.hifz.title} />
      <div className="relative flex items-end justify-between gap-4">
        <div>
          <p className="font-amiri text-[1.5rem] leading-none text-emerald">جزء عمّ</p>
          <p className="mt-2 text-[.85rem] text-ink-400">{t.hifz.juz}</p>
        </div>
        <p className="font-display text-[2.4rem] leading-none text-ink" dir="ltr">{done}<span className="text-[1.1rem] text-ink-400"> / 37</span></p>
      </div>
      <div className="relative mt-5 grid grid-cols-[repeat(13,minmax(0,1fr))] gap-[6px]" dir="rtl">
        {[...surahs].reverse().map((n) => {
          const st = n >= 87 ? 0 : n === 86 ? 1 : 2;
          return (
            <span key={n} title={`${t.hifz.surah} ${n}`}
              className={`aspect-square rotate-45 scale-[.78] rounded-[3px] transition-transform duration-300 hover:scale-100 ${st === 0 ? "bg-emerald" : st === 1 ? "animate-pulse bg-gold" : "bg-gold/20"}`} />
          );
        })}
      </div>
      <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 hairline-t">
        <p className="text-[.85rem] text-ink-600">{t.hifz.next} : <span className="font-medium text-emerald">{t.hifz.nextName}</span> <span className="font-amiri text-[1.05rem] text-gold-600">· الطارق</span></p>
        <div className="flex gap-3 text-[.72rem] text-ink-400">
          {t.hifz.legend.map((l, i) => <span key={l} className="flex items-center gap-1.5"><i className={`h-2 w-2 rotate-45 ${["bg-emerald", "bg-gold", "bg-gold/25"][i]}`} />{l}</span>)}
        </div>
      </div>
    </Card>
  );
}

function Agenda({ t, sessions, now, next, go }) {
  const today = startOfDay(now);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState("all");
  const list = sessions.filter((s) => s.d === sel && (filter === "all" || s.f === filter));
  const fmt = (d, o) => new Intl.DateTimeFormat(t.locale, o).format(d);
  return (
    <Card>
      <CardHead title={t.agenda.title} action={t.agenda.full} onAction={() => go("schedule")} />
      <div className="mb-4 flex flex-wrap gap-2">
        {["all", "1/1", "1/2", "5–10"].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[.78rem] font-medium transition-all ${filter === f ? "bg-emerald text-parchment" : "text-ink-600 hairline hover:bg-parchment-100"}`}>
            {f !== "all" && <i className={`h-1.5 w-1.5 rounded-full ${FORMAT_DOT[f]}`} />}
            {f === "all" ? t.agenda.all : t.formats[f]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((d, i) => {
          const ds = sessions.filter((s) => s.d === i && (filter === "all" || s.f === filter));
          const on = sel === i;
          return (
            <button key={i} onClick={() => setSel(i)} aria-pressed={on}
              className={`relative flex flex-col items-center rounded-2xl py-2.5 transition-all duration-300 ${on ? "bg-emerald text-parchment shadow-leaf" : "hover:bg-parchment-100"} ${i === 0 && !on ? "ring-1 ring-gold/60" : ""}`}>
              <span className={`text-[.7rem] ${on ? "text-gold-300" : "text-ink-400"}`}>{fmt(d, { weekday: "short" })}</span>
              <span className="mt-0.5 font-display text-[1.25rem] leading-tight" dir="ltr">{d.getDate()}</span>
              <span className="mt-1 flex h-1.5 gap-[3px]">{ds.map((s, j) => <i key={j} className={`h-1.5 w-1.5 rounded-full ${FORMAT_DOT[s.f]}`} />)}</span>
            </button>
          );
        })}
      </div>
      <ul key={`${sel}-${filter}`} className="mt-4 animate-fadeUp space-y-2.5">
        {list.length === 0 && <li className="rounded-2xl bg-parchment-100 p-5 text-center text-[.88rem] text-ink-400">{t.agenda.empty}</li>}
        {list.map((s, i) => {
          const isNext = next && s.start.getTime() === next.start.getTime();
          return (
            <li key={i} className={`flex items-center gap-4 rounded-2xl p-4 transition-colors ${isNext ? "bg-gold/[.09] ring-1 ring-gold/40" : "hairline hover:bg-parchment-100"}`}>
              <div className="w-14 shrink-0 text-center">
                <p className="font-display text-[1.2rem] leading-none text-emerald" dir="ltr">{fmt(s.start, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</p>
                <p className="mt-1 text-[.72rem] text-ink-400"><span dir="ltr">{s.dur}</span> {t.agenda.min}</p>
              </div>
              <span className={`w-[3px] self-stretch rounded-full ${FORMAT_DOT[s.f]}`} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{t.topics[s.k]}</p>
                <p className="mt-0.5 truncate text-[.8rem] text-ink-400">{t.courses[s.c][0]} · {t.teachers[TEACHER[s.c]]}</p>
              </div>
              <div className="hidden sm:block"><FormatBadge f={s.f} t={t} /></div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Materials({ t, go }) {
  const [f, setF] = useState(0);
  const types = [null, "pdf", "audio", "video"];
  const icon = { pdf: FileText, audio: Headphones, video: PlayCircle };
  const tone = { pdf: "bg-emerald/[.07] text-emerald", audio: "bg-gold/15 text-gold-600", video: "bg-ink/[.06] text-ink" };
  const list = MATERIALS.filter((m) => !types[f] || m.type === types[f]);
  return (
    <Card>
      <CardHead title={t.mat.title} action={t.mat.all} onAction={() => go("materials")} />
      <div className="mb-4 flex gap-1 rounded-full bg-parchment-100 p-1 hairline">
        {t.mat.filters.map((x, i) => (
          <button key={x} onClick={() => setF(i)} className={`flex-1 rounded-full py-1.5 text-[.78rem] font-medium transition-all ${f === i ? "bg-parchment text-emerald shadow-sm" : "text-ink-400 hover:text-ink"}`}>{x}</button>
        ))}
      </div>
      <ul key={f} className="animate-fadeUp">
        {list.map((m) => {
          const Icon = icon[m.type];
          return (
            <li key={m.k}>
              <button onClick={() => go("materials")} className="group flex w-full items-center gap-3.5 py-3 text-start hairline-b last:border-0">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone[m.type]}`}><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[.92rem] font-medium text-ink transition-colors group-hover:text-emerald">{t.mat.items[m.k]}</span>
                    {m.isNew && <span className="shrink-0 rounded-full bg-gold px-2 py-0.5 text-[.66rem] font-semibold text-ink">{t.mat.isNew}</span>}
                  </span>
                  <span className="mt-0.5 block text-[.78rem] text-ink-400">{t.courses[m.c][0]} · <span dir="ltr">{m.size}</span></span>
                </span>
                <ArrowUpRight className={`h-4 w-4 shrink-0 text-gold-600 opacity-0 transition-all group-hover:opacity-100 ${Flip}`} />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Exams({ t, now }) {
  const days = Math.max(0, Math.ceil((EXAM_DATE - now) / 864e5));
  const fmt = new Intl.DateTimeFormat(t.locale, { weekday: "long", day: "numeric", month: "long" }).format(EXAM_DATE);
  return (
    <Card>
      <CardHead title={t.exams.title} />
      <div className="relative overflow-hidden rounded-2xl bg-ink p-5 text-parchment">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
        <div className="relative flex items-center gap-4">
          <div className="arch-sm grid h-[72px] w-[60px] shrink-0 place-items-center bg-gold text-ink">
            <span className="text-center leading-none"><span className="block font-display text-[1.6rem]" dir="ltr">{days}</span><span className="text-[.62rem]">{t.next.u[0]}</span></span>
          </div>
          <div className="min-w-0">
            <p className="text-[.76rem] text-gold-300">{t.exams.upcoming}</p>
            <p className="mt-0.5 font-display text-[1.08rem] leading-snug">{t.exams.exam}</p>
            <p className="mt-1 text-[.78rem] text-parchment/60">{fmt}</p>
          </div>
        </div>
      </div>
      <p className="mb-2 mt-5 text-[.8rem] text-ink-400">{t.exams.results}</p>
      <ul>
        {t.exams.items.map(([name, score]) => {
          const [a, b] = score.replace(",", ".").split("/").map(Number);
          const pct = (a / b) * 100;
          return (
            <li key={name} className="py-2.5 hairline-b last:border-0">
              <div className="flex items-center justify-between gap-3">
                <span className="truncate text-[.88rem] text-ink">{name}</span>
                <span className="font-display text-[1.05rem] text-emerald" dir="ltr">{score}</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-gold/20"><div className="h-full rounded-full bg-gradient-to-r from-emerald to-emerald-300 rtl:bg-gradient-to-l" style={{ width: `${pct}%` }} /></div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Certificates({ t, onPreview }) {
  const fmt = (d) => new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T12:00:00"));
  return (
    <Card>
      <CardHead title={t.certs.title} icon={Award} />
      <div className="grid gap-4 sm:grid-cols-3">
        {CERTS.map((c, i) => {
          const ok = !!c.date;
          return (
            <article key={i} className={`group relative overflow-hidden rounded-[18px] p-5 pt-6 text-center transition-all duration-500 ${ok ? "bg-parchment-100 hairline hover:-translate-y-1 hover:shadow-leaf" : "border border-dashed border-gold/40"}`}>
              {ok && <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />}
              <div className={`relative mx-auto grid h-[86px] w-[72px] place-items-center arch ${ok ? "bg-emerald" : "bg-gold/10"}`}>
                <ArchLine className={ok ? "text-gold/60" : "text-gold/40"} inset={5} />
                <Khatam className={`h-8 w-8 transition-transform duration-1000 group-hover:rotate-45 ${ok ? "text-gold" : "text-gold/50"}`} sw={1.3} />
              </div>
              <p className="relative mt-4 font-display text-[1.02rem] leading-snug text-ink">{t.courses[c.c][0]}</p>
              <p className="relative text-[.82rem] text-gold-600">{t.certs.lvls[i]}</p>
              {ok ? (
                <>
                  <p className="relative mt-2 text-[.74rem] text-ink-400">{t.certs.obtained} {fmt(c.date)}</p>
                  <button onClick={() => onPreview(i)} className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald px-4 py-2 text-[.8rem] font-medium text-parchment hover:bg-emerald-700">{t.certs.preview}</button>
                </>
              ) : (
                <>
                  <div className="relative mx-auto mt-3 h-1 w-3/4 overflow-hidden rounded-full bg-gold/20"><div className="h-full rounded-full bg-gold" style={{ width: `${c.pct}%` }} /></div>
                  <p className="relative mt-2 text-[.74rem] text-ink-400">{t.certs.progress} · <span dir="ltr">{100 - c.pct}%</span> {t.certs.remaining}</p>
                </>
              )}
            </article>
          );
        })}
      </div>
    </Card>
  );
}

function SideStack({ t, now, go }) {
  const [reg, setReg] = useState(false);
  const dleft = Math.max(0, Math.ceil((MINBAR_DATE - now) / 864e5));
  const until = new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date("2027-02-28T12:00:00"));
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-[22px] bg-emerald-900 p-5 text-parchment sm:p-6">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.1]" />
        <span className="pointer-events-none absolute -bottom-6 end-3 font-amiri text-[5.5rem] leading-none text-gold/[.13]">المنبر</span>
        <div className="relative">
          <p className="flex items-center gap-2 text-[.8rem] text-gold-300"><Mic className="h-4 w-4" />{t.minbar.title} · {t.minbar.in} <span dir="ltr">{dleft}</span> {t.minbar.days}</p>
          <p className="mt-2 font-display text-[1.2rem] leading-snug">{t.minbar.topic}</p>
          <button onClick={() => setReg((r) => !r)} className={`mt-4 flex items-center gap-2 rounded-full px-4 py-2 text-[.82rem] font-medium transition-all ${reg ? "bg-parchment text-emerald" : "bg-gold text-ink hover:bg-gold-300"}`}>
            {reg ? <Check className="h-4 w-4" /> : <Bell className="h-4 w-4" />}{reg ? t.minbar.done : t.minbar.reg}
          </button>
        </div>
      </section>

      <Card>
        <CardHead title={t.subs.title} icon={CreditCard} />
        <p className="font-display text-[1.15rem] text-ink">{t.subs.plan}</p>
        <p className="mt-1 flex items-center gap-2 text-[.84rem] text-ink-600"><span className="h-2 w-2 rounded-full bg-emerald" />{t.subs.active} {until}</p>
        <button onClick={() => go("payments")} className="ink-link mt-4 inline-flex items-center gap-1.5 text-[.84rem] font-medium text-emerald">{t.subs.receipts}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} /></button>
      </Card>

      <Card>
        <CardHead title={t.att.title} icon={Check} />
        <p className="text-[.8rem] text-ink-400">{t.att.last}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ATTENDANCE.map((a, i) => (
            <span key={i} title={a ? t.att.present : t.att.absent} className={`grid h-7 w-7 place-items-center rounded-lg text-[.7rem] ${a ? "bg-emerald text-gold-300" : "border border-dashed border-gold text-gold-600"}`}>
              {a ? <Check className="h-3.5 w-3.5" /> : "J"}
            </span>
          ))}
        </div>
        <div className="mt-3 flex gap-4 text-[.72rem] text-ink-400">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald" />{t.att.present}</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm border border-dashed border-gold" />{t.att.absent}</span>
        </div>
      </Card>
    </div>
  );
}

/* ───────────────────────────── Certificate preview ───────────────────────────── */

function CertificateModal({ t, idx, onClose, toast }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onClose]);
  const c = CERTS[idx];
  const date = new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(c.date + "T12:00:00"));
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={t.cert.heading}>
      <div className="fixed inset-0 bg-emerald-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[680px] animate-fadeUp">
        <div className="relative overflow-hidden rounded-[6px] bg-parchment p-3 shadow-2xl">
          <div className="relative rounded-[2px] border border-gold p-1.5">
            <div className="relative overflow-hidden border border-gold/50 px-6 pb-8 pt-6 text-center sm:px-12">
              <div className="zellige pointer-events-none absolute inset-0 opacity-[.07]" />
              {[["top-2 start-2"], ["top-2 end-2"], ["bottom-2 start-2"], ["bottom-2 end-2"]].map(([p]) => <Khatam key={p} className={`absolute h-6 w-6 text-gold/70 ${p}`} sw={1.2} />)}
              <div className="relative mx-auto grid h-[92px] w-[78px] place-items-center arch bg-emerald">
                <ArchLine className="text-gold/70" inset={5} />
                <Khatam className="h-9 w-9 text-gold" sw={1.3} />
              </div>
              <p className="relative mt-3 font-amiri text-[1.35rem] text-emerald">أكاديمية البيان</p>
              <h3 className="relative mt-3 font-display text-[clamp(1.6rem,4vw,2.3rem)] text-ink">{t.cert.heading}</h3>
              {t.dir === "ltr" && <p className="relative font-amiri text-[1.15rem] text-gold-600">شهادة نجاح</p>}
              <p className="relative mt-5 text-[.92rem] text-ink-600">{t.cert.certifies}</p>
              <p className="relative mt-1 font-display text-[clamp(1.7rem,4.5vw,2.4rem)] italic text-emerald">{t.user}</p>
              <div className="relative mx-auto my-2 h-px w-40 bg-gradient-to-r from-transparent via-gold to-transparent" />
              <p className="relative text-[.92rem] text-ink-600">{t.cert.done} <strong className="font-semibold text-ink">{t.certs.lvls[idx]}</strong> {t.cert.in} <strong className="font-semibold text-ink">{t.courses[c.c][0]}</strong>.</p>
              <div className="relative mt-8 grid grid-cols-[1fr_auto_1fr] items-end gap-4 text-[.78rem] text-ink-400">
                <div><div className="mx-auto mb-1.5 h-px w-full max-w-[150px] bg-ink/25" />{t.cert.dir}</div>
                <div className="relative grid h-[74px] w-[74px] place-items-center rounded-full bg-gold/90 text-ink shadow-leaf">
                  <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-spinSlow"><defs><path id="seal" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" /></defs><text fontSize="9" fill="#1E201D" letterSpacing="2"><textPath href="#seal">AL-BAYAN · البيان · AL-BAYAN · البيان ·</textPath></text></svg>
                  <Khatam className="h-7 w-7" sw={1.6} />
                </div>
                <div><div className="mx-auto mb-1.5 h-px w-full max-w-[150px] bg-ink/25" />{t.cert.ref}</div>
              </div>
              <p className="relative mt-6 text-[.76rem] text-ink-400">{t.cert.on} {date} · {t.cert.no} <span dir="ltr">AB-{c.date.slice(0, 4)}-{String(1042 + idx * 37)}</span></p>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button onClick={() => toast(t.cert.notice)} className="flex items-center gap-2 rounded-full bg-gold px-5 py-3 font-medium text-ink hover:bg-gold-300"><Download className="h-4 w-4" />{t.cert.download}</button>
          <button onClick={onClose} className="flex items-center gap-2 rounded-full bg-parchment px-5 py-3 font-medium text-emerald"><X className="h-4 w-4" />{t.cert.close}</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── App ───────────────────────────── */

export default function LearnerDashboard({ initialLang = "fr" }) {
  const [lang, setLangState] = useState(initialLang);
  const [fading, setFading] = useState(false);
  const [active, setActive] = useState("dashboard");
  const [notifs, setNotifs] = useState([false, false, true, true]);
  const [cert, setCert] = useState(null);
  const [toastMsg, setToastMsg] = useState("");
  const t = D[lang];
  const now = useNow();

  const setLang = (l) => {
    if (l === lang) return;
    setFading(true);
    setTimeout(() => { setLangState(l); try { localStorage.setItem("albayan-lang", l); } catch (e) {} requestAnimationFrame(() => setFading(false)); }, 200);
  };
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    window.claude?.hot?.snapshot?.(() => ({ lang }));
  }, [lang, t.dir]);

  const toast = (m) => { setToastMsg(m); clearTimeout(toast.id); toast.id = setTimeout(() => setToastMsg(""), 3200); };
  const go = (k) => {
    if (k === "dashboard") { setActive(k); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (k === "soon") return toast(t.next.soon);
    toast(t.toast);
  };

  // Sessions anchored on today's date, so the prototype always looks current
  const today = startOfDay(now).getTime();
  const sessions = useMemo(() => SESSIONS.map((s) => {
    const start = addDays(new Date(today), s.d); start.setHours(s.h, s.m, 0, 0);
    return { ...s, start, end: new Date(start.getTime() + s.dur * 6e4) };
  }), [today]);
  const next = sessions.find((s) => s.end > now);

  return (
    <div className="flex min-h-screen bg-parchment text-ink">
      <Sidebar t={t} active={active} go={go} />
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        <TopBar t={t} lang={lang} setLang={setLang} notifs={notifs} setNotifs={setNotifs} go={go} />
        <main key={lang} className={`relative mx-auto max-w-[1320px] space-y-6 px-4 py-6 transition-opacity duration-200 sm:px-6 lg:px-8 lg:py-8 ${fading ? "opacity-0" : "opacity-100"}`}>
          <div className="zellige pointer-events-none absolute inset-x-0 top-0 h-64 opacity-[.06] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="relative animate-fadeUp"><Welcome t={t} now={now} /></div>

          <div className="relative grid animate-fadeUp gap-6 [animation-delay:.05s] xl:grid-cols-12">
            <div className="xl:col-span-7"><NextLesson t={t} next={next} now={now} go={go} /></div>
            <div className="xl:col-span-5"><Stats t={t} /></div>
          </div>

          <div className="grid animate-fadeUp gap-6 [animation-delay:.1s] xl:grid-cols-12">
            <div className="xl:col-span-7"><Progress t={t} go={go} /></div>
            <div className="xl:col-span-5"><Hifz t={t} /></div>
          </div>

          <div className="grid animate-fadeUp gap-6 [animation-delay:.15s] xl:grid-cols-12">
            <div className="xl:col-span-7"><Agenda t={t} sessions={sessions} now={now} next={next} go={go} /></div>
            <div className="xl:col-span-5"><Materials t={t} go={go} /></div>
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            <div className="space-y-6 xl:col-span-8">
              <Certificates t={t} onPreview={setCert} />
              <Exams t={t} now={now} />
            </div>
            <div className="xl:col-span-4"><SideStack t={t} now={now} go={go} /></div>
          </div>
        </main>
      </div>

      <BottomNav t={t} active={active} go={go} />
      {cert !== null && <CertificateModal t={t} idx={cert} onClose={() => setCert(null)} toast={toast} />}

      <div aria-live="polite" className={`fixed bottom-24 start-1/2 z-[60] -translate-x-1/2 rtl:translate-x-1/2 transition-all duration-500 lg:bottom-8 ${toastMsg ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
        <p className="flex w-max max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-[.86rem] text-parchment shadow-2xl"><Khatam className="h-4 w-4 text-gold" sw={1.5} />{toastMsg}</p>
      </div>
    </div>
  );
}
