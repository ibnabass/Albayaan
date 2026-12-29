/**
 * Données d'exemple de la phase 4 (mode démo), datées par rapport au jour courant.
 * Enseignante de démonstration : Aïcha Diop (groupe Tajwid sample-g2). Apprenante : Fatou Sow.
 */
import { DEMO_LEARNER } from "@/lib/scheduling/sample";
import type { Announcement, Assignment, Material, Recitation, Report, Submission } from "./types";

const at = (days: number, hour = 12) => { const d = new Date(); d.setUTCHours(hour, 0, 0, 0); d.setUTCDate(d.getUTCDate() + days); return d.toISOString(); };
const F = DEMO_LEARNER;

const mat = (id: string, group_id: string, title: string, kind: Material["kind"], days: number, extra: Partial<Material> = {}): Material => ({
  id, group_id, session_id: null, title, description: null, kind, file_name: kind === "link" ? null : `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${kind === "audio" ? "mp3" : kind === "video" ? "mp4" : "pdf"}`,
  size_bytes: kind === "audio" ? 6_400_000 : kind === "video" ? 84_000_000 : 820_000, external_url: kind === "link" ? "https://quran.com/67" : null,
  has_file: kind !== "link", is_published: true, created_at: at(days), ...extra,
});

export const SAMPLE_MATERIALS: Material[] = [
  mat("sample-m1", "sample-g2", "Tableau des règles du nūn sākin", "pdf", -20, { description: "Iẓhār, idghām, iqlāb, ikhfāʾ — avec exemples tirés de Juz' ʿAmma." }),
  mat("sample-m2", "sample-g2", "Récitation modèle — Al-Mulk 1-15", "audio", -12, { description: "À écouter trois fois avant la séance de lundi." }),
  mat("sample-m3", "sample-g2", "Les prolongations (madd) — cours filmé", "video", -5),
  mat("sample-m4", "sample-g2", "Sourate Al-Mulk sur Quran.com", "link", -3),
  mat("sample-m5", "sample-g2", "Fiche du mīm sākin (brouillon)", "pdf", -1, { is_published: false }),
  mat("sample-m6", "sample-g1", "Le duel et le pluriel — fiche de synthèse", "pdf", -9),
  mat("sample-m7", "sample-g1", "Vocabulaire de la maison", "audio", -4),
  mat("sample-m8", "sample-g3", "Fiqh de la prière — plan du cours", "pdf", -6),
];

export const SAMPLE_ASSIGNMENTS: Assignment[] = [
  { id: "sample-a1", group_id: "sample-g2", title: "Repérer les règles du nūn sākin", instructions: "Dans la sourate Al-Mulk (versets 1 à 15), relevez cinq exemples d'ikhfāʾ et trois d'idghām. Indiquez le verset et la lettre concernée.", due_at: at(-6, 22), max_score: 20, allow_files: true, material_id: "sample-m1", is_published: true, created_at: at(-14) },
  { id: "sample-a2", group_id: "sample-g2", title: "Enregistrement : Al-Mulk 1-10", instructions: "Enregistrez votre récitation des versets 1 à 10 (fichier audio) en appliquant les règles vues en cours.", due_at: at(4, 22), max_score: 20, allow_files: true, material_id: "sample-m2", is_published: true, created_at: at(-2) },
  { id: "sample-a3", group_id: "sample-g1", title: "Rédaction : ma famille", instructions: "Écrivez six phrases en arabe pour présenter votre famille, en utilisant le duel au moins deux fois.", due_at: at(2, 22), max_score: 20, allow_files: true, material_id: null, is_published: true, created_at: at(-5) },
  { id: "sample-a4", group_id: "sample-g3", title: "Questions sur les conditions de la prière", instructions: "Répondez en quelques lignes aux cinq questions distribuées en séance.", due_at: at(-10, 22), max_score: 10, allow_files: false, material_id: "sample-m8", is_published: true, created_at: at(-18) },
];

export const SAMPLE_SUBMISSIONS: Submission[] = [
  { id: "sample-sub1", assignment_id: "sample-a1", learner_id: F, body: "Ikhfāʾ : v.3 (مِن تَفَاوُتٍ), v.5 ... Idghām : v.2, v.8, v.11.", file_name: null, has_file: false, status: "graded", submitted_at: at(-7, 20), score: 16, feedback: "Très bon repérage. Attention à l'idghām sans ghunna du verset 11 : revoyez la différence avec ghunna.", graded_at: at(-4) },
  { id: "sample-sub2", assignment_id: "sample-a1", learner_id: "sample-l3", body: null, file_name: "regles-nun-ousmane.pdf", has_file: true, status: "submitted", submitted_at: at(-6, 21), score: null, feedback: null, graded_at: null },
  { id: "sample-sub3", assignment_id: "sample-a2", learner_id: "sample-l3", body: null, file_name: "al-mulk-1-10.m4a", has_file: true, status: "submitted", submitted_at: at(-1, 19), score: null, feedback: null, graded_at: null },
  { id: "sample-sub4", assignment_id: "sample-a4", learner_id: F, body: "1. La pureté rituelle... 2. L'entrée du temps...", file_name: null, has_file: false, status: "graded", submitted_at: at(-11), score: 8.5, feedback: "Réponses justes et claires.", graded_at: at(-8) },
];

export const SAMPLE_REPORTS: Report[] = [
  { id: "sample-r1", group_id: "sample-g2", learner_id: F, author_name: "Oustaza Aïcha Diop", skills: { tajwid: 4, makharij: 3, fluency: 4, memorization: 4 },
    strengths: "Régularité exemplaire et très bonne écoute des corrections.", to_improve: "Les lettres emphatiques (ص ض ط ظ) et la durée des madd.", next_goals: "Mémoriser Al-Mulk 16-30 avant les vacances.", advice: "continue", shared: true, created_at: at(-15) },
  { id: "sample-r2", group_id: "sample-g1", learner_id: F, author_name: "Oustaz Ibrahima Ndiaye", skills: { reading: 4, writing: 3, comprehension: 4, oral: 3, grammar: 3 },
    strengths: "Lecture fluide, bon vocabulaire.", to_improve: "Accords du duel à l'écrit.", next_goals: "Rédiger des textes courts sans voyelles.", advice: "continue", shared: true, created_at: at(-20) },
];

export const SAMPLE_RECITATIONS: Recitation[] = [
  { id: "sample-rc1", group_id: "sample-g2", learner_id: F, surah: 67, from_ayah: 1, to_ayah: 5, kind: "memorization", grade: "excellent", note: null, created_at: at(-24) },
  { id: "sample-rc2", group_id: "sample-g2", learner_id: F, surah: 67, from_ayah: 6, to_ayah: 10, kind: "memorization", grade: "good", note: "Hésitation au verset 8.", created_at: at(-17) },
  { id: "sample-rc3", group_id: "sample-g2", learner_id: F, surah: 67, from_ayah: 11, to_ayah: 15, kind: "memorization", grade: "review", note: "À reprendre : versets 13-14.", created_at: at(-10) },
  { id: "sample-rc4", group_id: "sample-g2", learner_id: F, surah: 78, from_ayah: 1, to_ayah: 40, kind: "revision", grade: "excellent", note: null, created_at: at(-3) },
  { id: "sample-rc5", group_id: "sample-g2", learner_id: "sample-l3", surah: 67, from_ayah: 1, to_ayah: 10, kind: "memorization", grade: "good", note: null, created_at: at(-10) },
];

export const SAMPLE_ANNOUNCEMENTS: Announcement[] = [
  { id: "sample-an1", group_id: "sample-g2", author_name: "Oustaza Aïcha Diop", body: "Pas de séance pendant les vacances de fin d'année. Reprise le lundi 4 janvier : révisez Al-Mulk 1-15, nous ferons une récitation individuelle.", pinned: true, created_at: at(-2) },
  { id: "sample-an2", group_id: "sample-g2", author_name: "Oustaza Aïcha Diop", body: "La récitation modèle est en ligne dans les supports. Écoutez-la avant de rendre votre enregistrement.", pinned: false, created_at: at(-12) },
  { id: "sample-an3", group_id: "sample-g1", author_name: "Oustaz Ibrahima Ndiaye", body: "Pensez à apporter votre cahier de vocabulaire jeudi.", pinned: false, created_at: at(-3) },
  { id: "sample-an4", group_id: "sample-g3", author_name: "Oustaz Moustapha Sall", body: "Le quiz sur la prière aura lieu samedi en début de séance.", pinned: true, created_at: at(-4) },
];
