// Génère supabase/seed_sample_content.sql à partir de src/content/sample/*.json
// Usage : node scripts/build-sample-seed.mjs
// Tout le contenu inséré est marqué is_sample = true (purge en une requête avant la mise en ligne).
import fs from "fs";

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/sample/${f}`, import.meta.url), "utf8"));
const teachers = read("teachers.json");
const programs = read("programs.json");
const news = read("news.json");
const minbar = read("minbar.json");
const library = read("library.json");
const placement = read("placement.json");

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => (v === null || v === undefined ? "null" : `${q(JSON.stringify(v))}::jsonb`);
const arr = (a, type) => `array[${a.map(q).join(",")}]::${type}[]`;

const out = ["-- Généré par scripts/build-sample-seed.mjs — NE PAS MODIFIER À LA MAIN", "begin;", ""];

out.push("-- Enseignants");
for (const t of teachers) {
  out.push(`insert into public.teachers (slug, name, name_ar, honorific, monogram, bio, subjects, specialties, teaching_languages, levels, formats, sort_order, is_sample) values (${[
    q(t.slug), q(t.name), q(t.name_ar), j(t.honorific), q(t.monogram), j(t.bio), j(t.subjects), arr(t.specialties, "text"),
    arr(t.teaching_languages, "public.content_lang"), `array[${t.levels.join(",")}]::int[]`, arr(t.formats, "public.course_format"), t.sort_order, "true",
  ].join(", ")}) on conflict (slug) do nothing;`);
}

out.push("", "-- Formations");
for (const p of programs) {
  out.push(`insert into public.programs (slug, discipline_id, title, summary, objectives, rhythm, levels, formats, sort_order, is_sample) values (${[
    q(p.slug), q(p.discipline_id), j(p.title), j(p.summary), j(p.objectives), j(p.rhythm), `array[${p.levels.join(",")}]::int[]`, arr(p.formats, "public.course_format"), p.sort_order, "true",
  ].join(", ")}) on conflict (slug) do nothing;`);
  for (const ts of p.teachers) {
    out.push(`insert into public.program_teachers (program_id, teacher_id) select p.id, t.id from public.programs p, public.teachers t where p.slug = ${q(p.slug)} and t.slug = ${q(ts)} on conflict do nothing;`);
  }
}

out.push("", "-- Actualités & tableau d'affichage");
for (const n of news.posts) {
  out.push(`insert into public.news_posts (slug, category, title, excerpt, body, is_pinned, published_at, is_sample) values (${[
    q(n.slug), q(n.category), j(n.title), j(n.excerpt), j(n.body), n.is_pinned, q(n.published_at), "true",
  ].join(", ")}) on conflict (slug) do nothing;`);
}
news.notices.forEach((n, i) => out.push(`insert into public.notices (text, ends_at, sort_order, is_sample) values (${j(n.text)}, ${q(n.ends_at)}, ${i}, true);`));

out.push("", "-- Al-Minbar : conférenciers, conférences, questionnaires");
for (const s of minbar.speakers) {
  out.push(`insert into public.minbar_speakers (slug, teacher_id, name, name_ar, honorific, monogram, bio, topics, sort_order, is_sample) values (${[
    q(s.slug), `(select id from public.teachers where slug = ${q(s.teacher)})`, q(s.name), q(s.name_ar), j(s.honorific), q(s.monogram), j(s.bio), j(s.topics), s.sort_order, "true",
  ].join(", ")}) on conflict (slug) do nothing;`);
}
for (const c of minbar.conferences) {
  out.push(`insert into public.minbar_conferences (slug, speaker_id, title, summary, theme, starts_at, duration_min, is_sample) values (${[
    q(c.slug), `(select id from public.minbar_speakers where slug = ${q(c.speaker)})`, j(c.title), j(c.summary), q(c.theme), q(c.starts_at), c.duration_min, "true",
  ].join(", ")}) on conflict (slug) do nothing;`);
  const base = minbar.defaultQuestions;
  const qs = c.quiz ? [base[0], { kind: "choice", prompt: c.quiz.prompt, options: c.quiz.options, correct: c.quiz.correct }, base[1], base[2]] : base;
  qs.forEach((qq, i) => out.push(`insert into public.minbar_questions (conference_id, position, kind, prompt, options, correct_index) select id, ${i + 1}, ${q(qq.kind)}, ${j(qq.prompt)}, ${j(qq.options ?? [])}, ${qq.correct ?? "null"} from public.minbar_conferences where slug = ${q(c.slug)} on conflict do nothing;`));
}

out.push("", "-- Bibliothèque");
for (const l of library) {
  out.push(`insert into public.library_items (slug, kind, discipline_id, level_rank, language, title, author, description, pages, duration_min, access, published_at, is_sample) values (${[
    q(l.slug), q(l.kind), q(l.discipline_id), l.level_rank ?? "null", q(l.language), j(l.title), j(l.author), j(l.description), l.pages ?? "null", l.duration_min ?? "null", q(l.access), q(l.published_at), "true",
  ].join(", ")}) on conflict (slug) do nothing;`);
}

out.push("", "-- Test de positionnement (même rotation des options que src/lib/enrolment/placement.ts)");
for (const [disc, list] of Object.entries(placement)) {
  list.forEach((qq, i) => {
    const pos = i + 1, k = pos % qq.options.length;
    const options = qq.options.map((_, j) => qq.options[(j + k) % qq.options.length]);
    const correct = (qq.correct - k + qq.options.length) % qq.options.length;
    out.push(`insert into public.placement_questions (discipline_id, level_rank, position, prompt, options, correct_index, is_sample) values (${[q(disc), qq.level, pos, j(qq.prompt), j(options), correct, "true"].join(", ")}) on conflict (discipline_id, position) do nothing;`);
  });
}

out.push("", "-- Fermeture d'exemple (cohérente avec l'actualité « vacances de fin d'année »)");
out.push(`insert into public.academy_closures (starts_on, ends_on, label) select '2026-12-28', '2027-01-02', ${j({ fr: "Vacances de fin d'année", ar: "عطلة نهاية السنة", en: "End-of-year holiday" })} where not exists (select 1 from public.academy_closures where starts_on = '2026-12-28');`);

out.push("", "commit;", "");
fs.writeFileSync(new URL("../supabase/seed_sample_content.sql", import.meta.url), out.join("\n"));
console.log(`seed_sample_content.sql : ${out.length} lignes`);
