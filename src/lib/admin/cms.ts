/**
 * Éditeur de contenus publics (phase 7) — description déclarative des entités.
 * Les mêmes définitions servent au formulaire (client/serveur) et à la validation dans les actions serveur :
 * seuls les champs déclarés ici peuvent être écrits.
 */
export type FieldType =
  | "slug" | "text" | "textAr" | "url" | "number" | "bool" | "datetime"
  | "select" | "multi"                // liste fixe (options) ou dynamique (source)
  | "l10n" | "l10nText" | "l10nList" | "l10nParas"   // {fr, ar, en} ; listes ; paragraphes
  | "file";                           // chemin dans un bucket de stockage

export type Field = {
  name: string; type: FieldType; required?: boolean; max?: number;
  options?: string[];                 // valeurs fixes (libellés : adm.options.<name>.<valeur> ou valeur brute)
  source?: "disciplines" | "teachers" | "speakers" | "conferences";
  numeric?: boolean;                  // valeurs numériques (niveaux)
  bucket?: "media" | "library"; accept?: string;
  nullable?: boolean; help?: boolean; wide?: boolean;
};

export type Entity = {
  key: string; table: string; title: string;  // champ affiché en titre
  order: { column: string; ascending: boolean };
  fields: Field[];
  relation?: "program_teachers";
  filter?: string;                    // champ par lequel la liste peut être filtrée (?f=)
};

const FORMATS = ["individual", "pair", "group"], LANGS = ["fr", "ar", "en"], LEVELS = ["1", "2", "3", "4"];

export const ENTITIES: Entity[] = [
  { key: "teachers", table: "teachers", title: "name", order: { column: "sort_order", ascending: true }, fields: [
    { name: "name", type: "text", required: true, max: 120 }, { name: "name_ar", type: "textAr", max: 120 }, { name: "slug", type: "slug", required: true },
    { name: "honorific", type: "l10n", max: 40 }, { name: "monogram", type: "textAr", max: 2 }, { name: "photo_path", type: "file", bucket: "media", accept: "image/*" },
    { name: "bio", type: "l10nText", required: true, max: 2000, wide: true }, { name: "subjects", type: "l10nList", max: 120, wide: true },
    { name: "specialties", type: "multi", source: "disciplines" }, { name: "teaching_languages", type: "multi", options: LANGS },
    { name: "levels", type: "multi", options: LEVELS, numeric: true }, { name: "formats", type: "multi", options: FORMATS },
    { name: "sort_order", type: "number" }, { name: "is_published", type: "bool" },
  ] },
  { key: "programs", table: "programs", title: "title", order: { column: "sort_order", ascending: true }, relation: "program_teachers", fields: [
    { name: "title", type: "l10n", required: true, max: 160, wide: true }, { name: "slug", type: "slug", required: true },
    { name: "discipline_id", type: "select", source: "disciplines", required: true },
    { name: "summary", type: "l10nText", required: true, max: 1200, wide: true }, { name: "objectives", type: "l10nList", max: 200, wide: true },
    { name: "rhythm", type: "l10n", max: 200, wide: true }, { name: "levels", type: "multi", options: LEVELS, numeric: true }, { name: "formats", type: "multi", options: FORMATS },
    { name: "sort_order", type: "number" }, { name: "is_published", type: "bool" },
  ] },
  { key: "news", table: "news_posts", title: "title", order: { column: "published_at", ascending: false }, fields: [
    { name: "title", type: "l10n", required: true, max: 200, wide: true }, { name: "slug", type: "slug", required: true },
    { name: "category", type: "select", options: ["announcement", "communique", "pedagogy", "minbar"], required: true },
    { name: "published_at", type: "datetime", required: true }, { name: "excerpt", type: "l10nText", required: true, max: 400, wide: true },
    { name: "body", type: "l10nParas", required: true, max: 20000, wide: true, help: true }, { name: "cover_path", type: "file", bucket: "media", accept: "image/*" },
    { name: "is_pinned", type: "bool" }, { name: "is_published", type: "bool" },
  ] },
  { key: "speakers", table: "minbar_speakers", title: "name", order: { column: "sort_order", ascending: true }, fields: [
    { name: "name", type: "text", required: true, max: 120 }, { name: "name_ar", type: "textAr", max: 120 }, { name: "slug", type: "slug", required: true },
    { name: "honorific", type: "l10n", max: 40 }, { name: "monogram", type: "textAr", max: 2 }, { name: "teacher_id", type: "select", source: "teachers", nullable: true },
    { name: "bio", type: "l10nText", required: true, max: 2000, wide: true }, { name: "topics", type: "l10nList", max: 120, wide: true }, { name: "sort_order", type: "number" },
  ] },
  { key: "conferences", table: "minbar_conferences", title: "title", order: { column: "starts_at", ascending: false }, fields: [
    { name: "title", type: "l10n", required: true, max: 200, wide: true }, { name: "slug", type: "slug", required: true },
    { name: "speaker_id", type: "select", source: "speakers", nullable: true }, { name: "theme", type: "select", options: ["language", "quran", "sciences", "society"], required: true },
    { name: "starts_at", type: "datetime", required: true }, { name: "duration_min", type: "number", required: true },
    { name: "summary", type: "l10nText", required: true, max: 2000, wide: true },
    { name: "stream_url", type: "url" }, { name: "replay_url", type: "url" }, { name: "is_published", type: "bool" },
  ] },
  { key: "questions", table: "minbar_questions", title: "prompt", order: { column: "position", ascending: true }, filter: "conference_id", fields: [
    { name: "conference_id", type: "select", source: "conferences", required: true }, { name: "position", type: "number", required: true },
    { name: "kind", type: "select", options: ["rating", "choice", "text"], required: true },
    { name: "prompt", type: "l10n", required: true, max: 300, wide: true }, { name: "options", type: "l10nList", max: 160, wide: true, help: true },
    { name: "correct_index", type: "number", nullable: true, help: true },
  ] },
  { key: "library", table: "library_items", title: "title", order: { column: "published_at", ascending: false }, fields: [
    { name: "title", type: "l10n", required: true, max: 200, wide: true }, { name: "slug", type: "slug", required: true },
    { name: "kind", type: "select", options: ["book", "pdf", "course_material", "audio", "video"], required: true },
    { name: "discipline_id", type: "select", source: "disciplines", nullable: true }, { name: "level_rank", type: "select", options: LEVELS, numeric: true, nullable: true },
    { name: "language", type: "select", options: LANGS, required: true }, { name: "access", type: "select", options: ["public", "members"], required: true },
    { name: "author", type: "l10n", max: 160 }, { name: "description", type: "l10nText", required: true, max: 2000, wide: true },
    { name: "pages", type: "number", nullable: true }, { name: "duration_min", type: "number", nullable: true },
    { name: "file_path", type: "file", bucket: "library" }, { name: "external_url", type: "url" },
    { name: "published_at", type: "datetime", required: true }, { name: "is_published", type: "bool" },
  ] },
];

export const entity = (key: string) => ENTITIES.find((e) => e.key === key) ?? null;

/** Valeur affichable d'un champ titre */
export function titleOf(row: Record<string, unknown>, e: Entity, locale: string) {
  const v = row[e.title];
  if (v && typeof v === "object") { const o = v as Record<string, string>; return o[locale] || o.fr || Object.values(o)[0] || "—"; }
  return String(v ?? "—");
}
