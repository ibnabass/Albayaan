import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { L10n } from "@/lib/l10n";

export type Stats = {
  generated_at: string;
  totals: { learners_active: number; teachers: number; groups: number; accounts: number; certificates: number; minbar_registrations: number; sessions_done_30d: number; sessions_cancelled_30d: number };
  enrolments_by_status: Record<string, number>; enrolments_by_format: Record<string, number>; enrolments_by_discipline: Record<string, number>;
  months: { month: string; enrolments: number; revenue_cents: number; attendance_rate: number | null }[];
  attendance: { rate: number | null; present: number; late: number; absent: number; excused: number };
  fill: { format: string; groups: number; members: number; capacity: number }[];
  exams: { graded: number; passed: number; avg_percent: number | null };
  homework: { expected: number; submitted: number };
  revenue: { succeeded_cents: number; pending_cents: number; by_method: Record<string, number> };
  minbar: { title: L10n; starts_at: string; registrations: number; responses: number }[];
  teachers: { name: string; groups: number; learners: number; sessions_30d: number }[];
};

/** Données d'exemple cohérentes (mode démo) */
function sample(months: number): Stats {
  const now = new Date();
  const list = Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1 - i), 1));
    const k = i + 12 - months;                         // indice sur 12 mois, pour une courbe stable
    const seasonal = [9, 7, 6, 5, 4, 3, 5, 14, 22, 18, 12, 10][d.getUTCMonth()];
    return { month: d.toISOString().slice(0, 7), enrolments: seasonal + Math.round(k * 0.8), revenue_cents: (380000 + k * 41000 + seasonal * 9000), attendance_rate: 82 + ((k * 7) % 9) };
  });
  return {
    generated_at: now.toISOString(),
    totals: { learners_active: 146, teachers: 9, groups: 31, accounts: 212, certificates: 58, minbar_registrations: 1284, sessions_done_30d: 214, sessions_cancelled_30d: 6 },
    enrolments_by_status: { pending_payment: 7, awaiting_validation: 4, active: 146, rejected: 3, cancelled: 11 },
    enrolments_by_format: { individual: 38, pair: 52, group: 56 },
    enrolments_by_discipline: { arabic: 71, quran: 52, islamic_sciences: 23 },
    months: list,
    attendance: { rate: 87.4, present: 1702, late: 96, absent: 171, excused: 88 },
    fill: [{ format: "individual", groups: 14, members: 14, capacity: 14 }, { format: "pair", groups: 11, members: 19, capacity: 22 }, { format: "group", groups: 6, members: 44, capacity: 60 }],
    exams: { graded: 211, passed: 182, avg_percent: 74.6 },
    homework: { expected: 640, submitted: 553 },
    revenue: { succeeded_cents: list.reduce((a, m) => a + m.revenue_cents, 0), pending_cents: 61500, by_method: { stripe: Math.round(list.reduce((a, m) => a + m.revenue_cents, 0) * 0.78), bank_transfer: Math.round(list.reduce((a, m) => a + m.revenue_cents, 0) * 0.22) } },
    minbar: [
      { title: { fr: "Le savoir, une lumière qui se transmet", ar: "العلم نورٌ يُتوارَث", en: "Knowledge, a light passed on" }, starts_at: new Date(now.getTime() + 21 * 864e5).toISOString(), registrations: 188, responses: 0 },
      { title: { fr: "La patience dans le Coran", ar: "الصبر في القرآن", en: "Patience in the Qur'an" }, starts_at: new Date(now.getTime() - 9 * 864e5).toISOString(), registrations: 242, responses: 131 },
      { title: { fr: "L'arabe, langue de la révélation", ar: "العربية لغة الوحي", en: "Arabic, the language of revelation" }, starts_at: new Date(now.getTime() - 40 * 864e5).toISOString(), registrations: 205, responses: 118 },
      { title: { fr: "Éduquer ses enfants avec bienveillance", ar: "تربية الأبناء بالرفق", en: "Raising children with kindness" }, starts_at: new Date(now.getTime() - 70 * 864e5).toISOString(), registrations: 311, responses: 167 },
    ],
    teachers: [
      { name: "Aïcha Diop", groups: 5, learners: 21, sessions_30d: 34 }, { name: "Ibrahima Ndiaye", groups: 6, learners: 26, sessions_30d: 39 },
      { name: "Khadija Fall", groups: 4, learners: 31, sessions_30d: 22 }, { name: "Moustapha Sall", groups: 4, learners: 33, sessions_30d: 25 },
    ],
  };
}

export async function getStats(months = 12): Promise<{ stats: Stats; demo: boolean }> {
  const s = await createClient();
  if (!s) return { stats: sample(months), demo: true };
  const { data, error } = await s.rpc("admin_stats", { p_months: months });
  if (error || !data) throw new Error(error?.message ?? "stats unavailable");
  return { stats: data as Stats, demo: false };
}
