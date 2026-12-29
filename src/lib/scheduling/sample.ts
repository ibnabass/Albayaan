/**
 * Données d'exemple de la phase 3 (mode démo) : groupes, créneaux et séances calculés autour de la date du jour,
 * pour que le prototype reste toujours « vivant ». Apprenante de démonstration : Fatou Sow. Enseignante : Aïcha Diop.
 */
import { addDays, dayOf, generateOccurrences } from "./time";
import type { AbsenceNotice, AttendanceRow, AttendanceStatus, Closure, Group, Session } from "./types";

export const DEMO_LEARNER = "sample-learner-fatou";
export const DEMO_TEACHER_SLUG = "aicha-diop";

const m = (id: string, name: string) => ({ learner_id: id, enrolment_id: null, name });
const FATOU = m(DEMO_LEARNER, "Fatou Sow");
const range = { starts_on: "2026-09-07", ends_on: "2027-06-30" };

export const SAMPLE_CLOSURES: Closure[] = [
  { id: "sample-closure-1", starts_on: "2026-12-28", ends_on: "2027-01-02", label: { fr: "Vacances de fin d'année", ar: "عطلة نهاية السنة", en: "End-of-year holiday" } },
];

export const SAMPLE_GROUPS: Group[] = [
  {
    id: "sample-g1", name: "Arabe — Fondamental · Binôme A", program_slug: "arabe-parcours-complet", discipline_id: "arabic", level_rank: 2, format: "pair",
    teacher_slug: "ibrahima-ndiaye", teacher_id: "sample-teacher-ibrahima", teacher_name: "Oustaz Ibrahima Ndiaye", capacity_min: 1, capacity_max: 2, timezone: "Europe/Paris",
    video_url: "https://zoom.us/j/0000000001", is_open: false, members: [FATOU, m("sample-l2", "Mariama Kane")],
    schedules: [{ id: "sample-s1", weekday: 2, start_time: "19:00", duration_min: 60, ...range }, { id: "sample-s2", weekday: 4, start_time: "19:00", duration_min: 60, ...range }], is_sample: true,
  },
  {
    id: "sample-g2", name: "Tajwid — Niveau 2 · Binôme", program_slug: "tajwid-lecture", discipline_id: "quran", level_rank: 2, format: "pair",
    teacher_slug: "aicha-diop", teacher_id: "sample-teacher-aicha", teacher_name: "Oustaza Aïcha Diop", capacity_min: 1, capacity_max: 2, timezone: "Europe/Paris",
    video_url: "https://zoom.us/j/0000000002", is_open: false, members: [FATOU, m("sample-l3", "Ousmane Ba")],
    schedules: [{ id: "sample-s3", weekday: 1, start_time: "18:30", duration_min: 60, ...range }, { id: "sample-s4", weekday: 3, start_time: "18:30", duration_min: 60, ...range }], is_sample: true,
  },
  {
    id: "sample-g3", name: "Sciences — Fondamental · Groupe A", program_slug: "fondamentaux-sciences-islamiques", discipline_id: "islamic_sciences", level_rank: 2, format: "group",
    teacher_slug: "moustapha-sall", teacher_id: "sample-teacher-moustapha", teacher_name: "Oustaz Moustapha Sall", capacity_min: 5, capacity_max: 10, timezone: "Europe/Paris",
    video_url: "https://zoom.us/j/0000000003", is_open: true,
    members: [FATOU, m("sample-l4", "Amina Ba"), m("sample-l5", "Ibrahima Faye"), m("sample-l6", "Khady Sarr"), m("sample-l7", "Omar Diouf"), m("sample-l8", "Seynabou Gueye"), m("sample-l9", "Cheikh Ndao")],
    schedules: [{ id: "sample-s5", weekday: 6, start_time: "10:00", duration_min: 90, ...range }], is_sample: true,
  },
  {
    id: "sample-g4", name: "Arabe enfants — Initiation · Samedi", program_slug: "arabe-enfants", discipline_id: "arabic", level_rank: 1, format: "group",
    teacher_slug: "khadija-fall", teacher_id: "sample-teacher-khadija", teacher_name: "Oustaza Khadija Fall", capacity_min: 5, capacity_max: 10, timezone: "Africa/Dakar",
    video_url: null, is_open: true,
    members: [m("sample-c1", "Youssouf Cissé"), m("sample-c2", "Awa Diallo"), m("sample-c3", "Moustapha Ndiaye"), m("sample-c4", "Ndeye Fall"), m("sample-c5", "Ismaïla Sy")],
    schedules: [{ id: "sample-s6", weekday: 6, start_time: "14:00", duration_min: 60, ...range }], is_sample: true,
  },
];

const TOPICS: Record<string, string[]> = {
  "sample-g1": ["La phrase nominale", "Le duel et le pluriel", "Le verbe au passé", "Les pronoms personnels", "La phrase verbale", "Révision et exercices"],
  "sample-g2": ["Règles du nūn sākin et du tanwīn", "Révision : sourate Al-Mulk", "Le mīm sākin", "Les prolongations (madd)", "Lecture guidée"],
  "sample-g3": ["Fiqh de la prière (2)", "Sīra : l'Hégire", "Les piliers de la foi", "Fiqh du jeûne"],
  "sample-g4": ["Les lettres ب ت ث", "Les voyelles courtes", "Mots du quotidien", "Petites sourates"],
};

/** Séances d'exemple sur [aujourd'hui − 28 j ; aujourd'hui + 35 j] */
export function sampleSessions(now = new Date()): Session[] {
  const today = dayOf(now, "Europe/Paris");
  const from = addDays(today, -28), to = addDays(today, 35);
  const list: Session[] = [];
  for (const g of SAMPLE_GROUPS) {
    let k = 0;
    const occ = g.schedules.flatMap((s) => generateOccurrences(s, g.timezone, SAMPLE_CLOSURES, from, to)).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    for (const o of occ) {
      const ended = new Date(o.ends_at).getTime() < now.getTime();
      list.push({
        id: `${g.id}-${o.day}-${o.starts_at.slice(11, 16).replace(":", "")}`, group_id: g.id, group_name: g.name, discipline_id: g.discipline_id, format: g.format,
        teacher_name: g.teacher_name, topic: TOPICS[g.id][k++ % TOPICS[g.id].length], starts_at: o.starts_at, ends_at: o.ends_at,
        status: ended ? "done" : "scheduled", cancelled_reason: null, is_makeup: false, timezone: g.timezone,
      });
    }
  }
  return list.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
}

/** Appel d'exemple pour les séances passées (déterministe) */
export function sampleAttendance(sessions: Session[], now = new Date()): AttendanceRow[] {
  const rows: AttendanceRow[] = [];
  for (const s of sessions) {
    if (new Date(s.ends_at).getTime() > now.getTime()) continue;
    const g = SAMPLE_GROUPS.find((x) => x.id === s.group_id)!;
    g.members.forEach((mb, i) => {
      const h = [...(s.id + mb.learner_id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
      const status: AttendanceStatus = h % 13 === 0 ? "absent" : h % 9 === 0 ? "excused" : h % 7 === 0 ? "late" : "present";
      rows.push({ session_id: s.id, learner_id: mb.learner_id, status, note: status === "excused" && i === 0 ? "Rendez-vous médical" : null });
    });
  }
  return rows;
}

export function sampleNotices(sessions: Session[], now = new Date()): AbsenceNotice[] {
  const next = sessions.find((s) => s.group_id === "sample-g2" && new Date(s.starts_at).getTime() > now.getTime() + 864e5);
  return next ? [{ session_id: next.id, learner_id: "sample-l3", reason: "Déplacement professionnel", created_at: now.toISOString() }] : [];
}
