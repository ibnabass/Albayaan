/** Examens et attestations d'exemple (mode démo), datés par rapport au jour courant. */
import { DEMO_LEARNER } from "@/lib/scheduling/sample";
import type { Attempt, Certificate, Exam, Question } from "./types";

const at = (days: number, hour = 12) => { const d = new Date(); d.setUTCHours(hour, 0, 0, 0); d.setUTCDate(d.getUTCDate() + days); return d.toISOString(); };

export const SAMPLE_QUESTIONS: Record<string, Question[]> = {
  "sample-e1": [
    { id: "sample-q1", type: "single", prompt: "Combien de lettres provoquent l'iẓhār (prononciation claire) du nūn sākin ?", options: ["4", "6", "15", "1"], correct: [1], points: 2, explanation: "Les six lettres de la gorge : ء هـ ع ح غ خ." },
    { id: "sample-q2", type: "single", prompt: "Dans « مِن بَعْدِ », quelle règle s'applique au nūn sākin ?", options: ["Iẓhār", "Idghām", "Iqlāb", "Ikhfāʾ"], correct: [2], points: 2, explanation: "Devant le bāʾ, le nūn se transforme en mīm : c'est l'iqlāb." },
    { id: "sample-q3", type: "multiple", prompt: "Parmi ces lettres, lesquelles entraînent l'idghām avec ghunna ?", options: ["ي", "ن", "ل", "م", "ر"], correct: [0, 1, 3], points: 3, explanation: "Les lettres de « ينمو » : yāʾ, nūn, mīm, wāw." },
    { id: "sample-q4", type: "single", prompt: "Combien de temps dure environ la ghunna ?", options: ["1 temps", "2 temps", "4 temps", "6 temps"], correct: [1], points: 1, explanation: null },
    { id: "sample-q5", type: "text", prompt: "Donnez un exemple d'ikhfāʾ tiré de la sourate Al-Mulk et expliquez-le en une phrase.", options: [], correct: null, points: 2, explanation: null },
  ],
  "sample-e2": [
    { id: "sample-q6", type: "single", prompt: "Quel est le pluriel de « كِتَاب » ?", options: ["كُتُب", "كِتَابَات", "كَاتِبُون", "مَكْتَب"], correct: [0], points: 2, explanation: "Pluriel brisé sur le schème فُعُل." },
    { id: "sample-q7", type: "single", prompt: "« الطَّالِبَانِ » est :", options: ["un singulier", "un duel", "un pluriel", "un nom propre"], correct: [1], points: 2, explanation: "La terminaison ـَانِ marque le duel au cas sujet." },
    { id: "sample-q8", type: "multiple", prompt: "Quelles phrases sont nominales ?", options: ["البَيْتُ كَبِيرٌ", "ذَهَبَ الوَلَدُ", "المُعَلِّمُ فِي الفَصْلِ", "يَكْتُبُ أَحْمَدُ"], correct: [0, 2], points: 2, explanation: "Elles commencent par un nom." },
  ],
};

export const SAMPLE_EXAMS: Exam[] = [
  { id: "sample-e1", group_id: "sample-g2", title: "Quiz : le nūn sākin et le tanwīn", description: "Cinq questions sur les quatre règles du nūn sākin. Une seule tentative, 15 minutes.", kind: "quiz",
    opens_at: at(-2, 6), closes_at: at(5, 22), duration_min: 15, pass_mark: 60, max_attempts: 1, show_correction: true, is_published: true, question_count: 5, total_points: 10 },
  { id: "sample-e3", group_id: "sample-g2", title: "Examen de fin de niveau 2 — Tajwid", description: "Examen écrit de validation du niveau, suivi d'une récitation orale avec votre enseignante. Une attestation est délivrée en cas de réussite (60 % minimum).", kind: "level",
    opens_at: at(18, 8), closes_at: at(21, 22), duration_min: 45, pass_mark: 60, max_attempts: 1, show_correction: false, is_published: true, question_count: 12, total_points: 30 },
  { id: "sample-e2", group_id: "sample-g1", title: "Contrôle : le duel et le pluriel", description: null, kind: "quiz",
    opens_at: at(-12, 6), closes_at: at(-9, 22), duration_min: 20, pass_mark: 50, max_attempts: 2, show_correction: true, is_published: true, question_count: 3, total_points: 6 },
  { id: "sample-e4", group_id: "sample-g3", title: "Examen de fin de niveau Fondamental — Sciences islamiques", description: null, kind: "level",
    opens_at: at(-30, 6), closes_at: at(-28, 22), duration_min: 60, pass_mark: 60, max_attempts: 1, show_correction: false, is_published: true, question_count: 20, total_points: 40 },
];

const F = DEMO_LEARNER;
export const SAMPLE_ATTEMPTS: (Attempt & { answers: Record<string, number[] | string>; text_scores: Record<string, number> })[] = [
  { id: "sample-at1", exam_id: "sample-e2", learner_id: F, attempt_no: 1, status: "graded", started_at: at(-11, 18), deadline_at: at(-11, 18), submitted_at: at(-11, 18),
    score: 4, max_score: 6, percent: 66.67, passed: true, feedback: null, answers: { "sample-q6": [0], "sample-q7": [1], "sample-q8": [0] }, text_scores: {} },
  { id: "sample-at2", exam_id: "sample-e4", learner_id: F, attempt_no: 1, status: "graded", started_at: at(-29, 9), deadline_at: at(-29, 10), submitted_at: at(-29, 10),
    score: 33, max_score: 40, percent: 82.5, passed: true, feedback: "Très bonne maîtrise du fiqh de la purification et de la prière.", answers: {}, text_scores: {} },
  { id: "sample-at3", exam_id: "sample-e1", learner_id: "sample-l3", attempt_no: 1, status: "submitted", started_at: at(-1, 19), deadline_at: at(-1, 19), submitted_at: at(-1, 19),
    score: null, max_score: 10, percent: null, passed: null, feedback: null, answers: { "sample-q1": [1], "sample-q2": [2], "sample-q3": [0, 1], "sample-q4": [1], "sample-q5": "مِن قَبْلِ : le nūn est caché devant le qāf, avec une ghunna de deux temps." }, text_scores: {} },
];

export const SAMPLE_CERTIFICATES: Certificate[] = [
  { id: "sample-c1", serial: "AB-2026-00014", verify_code: "7F3A9C21DE", kind: "level", learner_id: F, learner_name: "Fatou Sow", group_id: "sample-g3", discipline_id: "islamic_sciences",
    program_title: { fr: "Fondamentaux des sciences islamiques", ar: "أساسيات العلوم الإسلامية", en: "Foundations of Islamic sciences" }, level_rank: 2, mention: "very_good", percent: 82.5, note: null, issued_at: at(-28), revoked: false },
  { id: "sample-c2", serial: "AB-2026-00003", verify_code: "B81E44F09A", kind: "level", learner_id: F, learner_name: "Fatou Sow", group_id: "sample-g1", discipline_id: "arabic",
    program_title: { fr: "Langue arabe — parcours complet", ar: "اللغة العربية — المسار الكامل", en: "Arabic language — full track" }, level_rank: 1, mention: "excellent", percent: 91, note: null, issued_at: at(-150), revoked: false },
];
