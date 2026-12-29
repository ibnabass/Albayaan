/** Messagerie et notifications d'exemple (mode démo), vues par l'apprenante Fatou Sow. */
import type { Contact, ConversationSummary, Notification, Thread } from "./types";

const ago = (min: number) => new Date(Date.now() - min * 60000).toISOString();
const inDays = (d: number, h = 18) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + d); x.setUTCHours(h, 0, 0, 0); return x.toISOString(); };
export const DEMO_ME = "sample-learner-fatou";

export const SAMPLE_CONTACTS: Contact[] = [
  { user_id: "sample-teacher-aicha", name: "Oustaza Aïcha Diop", role: "teacher", context: "Tajwid — Niveau 2 · Binôme" },
  { user_id: "sample-teacher-ibrahima", name: "Oustaz Ibrahima Ndiaye", role: "teacher", context: "Arabe — Fondamental · Binôme A" },
  { user_id: "sample-teacher-moustapha", name: "Oustaz Moustapha Sall", role: "teacher", context: "Sciences — Fondamental · Groupe A" },
];

export const SAMPLE_THREADS: Thread[] = [
  { id: "sample-conv1", kind: "direct", subject: "Question sur le madd", group_id: null, group_name: null,
    members: [{ id: DEMO_ME, name: "Fatou Sow", role: "learner" }, { id: "sample-teacher-aicha", name: "Oustaza Aïcha Diop", role: "teacher" }],
    messages: [
      { id: "m1", sender_id: DEMO_ME, sender: "Fatou Sow", body: "Salam aleykoum Oustaza, combien de temps dure le madd lāzim ? Je confonds avec le madd ʿāriḍ.", created_at: ago(26 * 60) },
      { id: "m2", sender_id: "sample-teacher-aicha", sender: "Oustaza Aïcha Diop", body: "Wa aleykoum salam Fatou. Le madd lāzim dure toujours six temps. Le madd ʿāriḍ li-s-sukūn peut durer deux, quatre ou six temps : on en reparle lundi avec des exemples.", created_at: ago(25 * 60) },
      { id: "m3", sender_id: DEMO_ME, sender: "Fatou Sow", body: "Merci beaucoup, c'est plus clair !", created_at: ago(24 * 60) },
      { id: "m4", sender_id: "sample-teacher-aicha", sender: "Oustaza Aïcha Diop", body: "J'ai ajouté un enregistrement dans les supports. Écoutez le verset 1 de Al-Mulk : le madd à la fin.", created_at: ago(40) },
    ] },
  { id: "sample-conv2", kind: "group", subject: "Révision avant les vacances", group_id: "sample-g1", group_name: "Arabe — Fondamental · Binôme A",
    members: [{ id: "sample-teacher-ibrahima", name: "Oustaz Ibrahima Ndiaye", role: "teacher" }, { id: DEMO_ME, name: "Fatou Sow", role: "learner" }, { id: "sample-l2", name: "Awa Diallo", role: "learner" }],
    messages: [
      { id: "m5", sender_id: "sample-teacher-ibrahima", sender: "Oustaz Ibrahima Ndiaye", body: "Pour jeudi : relisez la leçon 7 et préparez trois phrases au duel.", created_at: ago(3 * 24 * 60) },
      { id: "m6", sender_id: "sample-l2", sender: "Awa Diallo", body: "D'accord, merci Oustaz !", created_at: ago(3 * 24 * 60 - 30) },
    ] },
  { id: "sample-conv3", kind: "support", subject: "Facture de décembre", group_id: null, group_name: null,
    members: [{ id: DEMO_ME, name: "Fatou Sow", role: "learner" }, { id: "sample-admin", name: "Secrétariat", role: "admin" }],
    messages: [
      { id: "m7", sender_id: DEMO_ME, sender: "Fatou Sow", body: "Bonjour, pourriez-vous m'envoyer la facture de décembre au nom de mon employeur ?", created_at: ago(6 * 24 * 60) },
      { id: "m8", sender_id: "sample-admin", sender: "Secrétariat", body: "Bonjour Fatou, c'est fait : la facture est disponible dans votre espace et vous a été envoyée par e-mail.", created_at: ago(5 * 24 * 60) },
    ] },
];

export const SAMPLE_CONVERSATIONS: ConversationSummary[] = SAMPLE_THREADS.map((th, i) => {
  const last = th.messages[th.messages.length - 1];
  return {
    id: th.id, kind: th.kind, subject: th.subject, group_name: th.group_name, last_message_at: last.created_at,
    participants: th.members.filter((m) => m.id !== DEMO_ME).map((m) => m.name).join(", "),
    last_body: last.body, last_sender: last.sender_id === DEMO_ME ? null : last.sender, unread: i === 0 ? 1 : 0, muted: false,
  };
});

export const SAMPLE_NOTIFICATIONS: Notification[] = [
  { id: "n1", kind: "message", data: { from: "Oustaza Aïcha Diop", excerpt: "J'ai ajouté un enregistrement dans les supports. Écoutez le verset 1 de Al-Mulk…" }, link: "/messages/sample-conv1", read_at: null, created_at: ago(40) },
  { id: "n2", kind: "session_day", data: { group: "Arabe — Fondamental · Binôme A", date: inDays(1, 18) }, link: "/espace/emploi-du-temps", read_at: null, created_at: ago(95) },
  { id: "n3", kind: "exam_published", data: { title: "Quiz : le nūn sākin et le tanwīn", group: "Tajwid — Niveau 2 · Binôme", closes: inDays(5, 22) }, link: "/espace/examens", read_at: null, created_at: ago(20 * 60) },
  { id: "n4", kind: "homework_graded", data: { title: "Repérer les règles du nūn sākin", score: 16, max: 20 }, link: "/espace/cours/sample-g2?onglet=homework", read_at: ago(60), created_at: ago(4 * 24 * 60) },
  { id: "n5", kind: "communique", data: { subject: { fr: "Fermeture pour les vacances de fin d'année", ar: "عطلة نهاية السنة", en: "End-of-year closure" }, excerpt: { fr: "L'académie sera fermée du 28 décembre au 2 janvier. Les cours reprennent le lundi 4 janvier. Bonnes fêtes à toutes et à tous !", ar: "تُغلق الأكاديمية من 28 ديسمبر إلى 2 يناير، وتُستأنف الدروس يوم الاثنين 4 يناير.", en: "The academy will be closed from 28 December to 2 January. Classes resume on Monday 4 January." } }, link: "/notifications", read_at: ago(2 * 24 * 60), created_at: ago(5 * 24 * 60) },
  { id: "n6", kind: "announcement", data: { group: "Tajwid — Niveau 2 · Binôme", excerpt: "Pas de séance pendant les vacances de fin d'année. Reprise le lundi 4 janvier." }, link: "/espace/cours/sample-g2?onglet=news", read_at: ago(2 * 24 * 60), created_at: ago(2 * 24 * 60 + 30) },
  { id: "n7", kind: "certificate", data: { serial: "AB-2026-00014" }, link: "/espace/attestations", read_at: ago(27 * 24 * 60), created_at: ago(28 * 24 * 60) },
];
