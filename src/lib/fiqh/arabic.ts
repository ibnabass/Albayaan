/** Normalisation et racinisation légère de l'arabe pour la recherche (sans dépendance). */

const HARAKAT = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;   // voyelles, tatwil
const NON_AR = /[^\u0621-\u064A0-9\s]/g;

export function normalizeArabic(s: string): string {
  return s
    .normalize("NFKC")
    .replace(HARAKAT, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(NON_AR, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Mots-outils très fréquents, sans valeur pour la recherche */
const STOP = new Set(("في من على الي عن ان او ما لا لم لن قد ثم هو هي هم هن ذلك هذا هذه تلك التي الذي الذين اذا اذ كان كانت يكون " +
  "قال قلت مالك وقال فقال له لها لهم به بها فيه فيها منه منها عليه عليها اليه وهو وهي ولا وما وان او بل حتي كل بعض غير " +
  "انه انها ولم ولو لو مع عند بين ايضا نعم اي ام فان وان ابن عبد الله رحمه رضي تعالي وفي ومن وعلي والي وعن فلا فما فهو فهي وكان فقد وقد").split(" "));

const PREFIXES = ["وبال", "فبال", "وكال", "وال", "فال", "بال", "كال", "لل", "ال"];
const SUFFIXES = ["هما", "كما", "تين", "تان", "هم", "هن", "ها", "كم", "نا", "ون", "ين", "ان", "ات", "يه", "ه", "ي"];

/** Racine approximative : retire article et préfixes collés, puis un suffixe, en gardant au moins 3 lettres */
export function stem(w: string): string {
  let t = w;
  for (const p of PREFIXES) if (t.startsWith(p) && t.length - p.length >= 3) { t = t.slice(p.length); break; }
  if (t.length >= 5 && (t[0] === "و" || t[0] === "ف") ) t = t.slice(1);
  if (t.length >= 5 && (t[0] === "ب" || t[0] === "ل" || t[0] === "ك") && !t.startsWith("ال")) t = t.slice(1);
  for (const s of SUFFIXES) if (t.endsWith(s) && t.length - s.length >= 3) { t = t.slice(0, -s.length); break; }
  if (t.endsWith("ء") && t.length > 3) t = t.slice(0, -1);   // virgule mal lue par l'OCR
  return t;
}

export function tokens(s: string): string[] {
  const out: string[] = [];
  for (const w of normalizeArabic(s).split(" ")) {
    if (w.length < 2 || STOP.has(w) || /^\d+$/.test(w)) continue;
    const st = stem(w);
    if (st.length >= 2 && !STOP.has(st)) out.push(st);
  }
  return out;
}
