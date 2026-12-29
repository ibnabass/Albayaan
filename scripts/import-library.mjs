#!/usr/bin/env node
/**
 * Verse des fichiers PDF dans la bibliothèque numérique (bucket privé « library » + table library_items).
 * À lancer sur votre ordinateur, depuis le dossier du projet :
 *
 *   node scripts/import-library.mjs --dry-run          (vérifie les fichiers, n'envoie rien)
 *   node scripts/import-library.mjs                    (envoie tout ce qui manque)
 *   node scripts/import-library.mjs --only nawadir     (un seul ouvrage : le début du slug)
 *
 * Options : --manifest scripts/library-fiqh.json (par défaut), --dir fiqh (dossier des PDF, par défaut).
 * Lit NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local : la clé reste sur votre machine.
 * Relançable sans risque : un fichier déjà envoyé avec la même taille n'est pas renvoyé, la fiche est mise à jour.
 */
import { readFile, stat } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def; };
const dryRun = args.includes("--dry-run");
const manifestPath = opt("manifest", "scripts/library-fiqh.json");
const dir = opt("dir", "fiqh");
const only = opt("only", "");
const BUCKET = "library";
const FOLDER = path.basename(manifestPath, ".json").replace(/^library-/, ""); // « fiqh »

// .env.local (sans dépendance) ; les variables déjà définies dans l'environnement priment
if (existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const items = manifest.items.filter((it) => !only || it.slug.startsWith(only));
const mb = (n) => `${(n / 1048576).toFixed(1)} Mo`;

// 1. Vérification des fichiers
let missing = 0, total = 0;
for (const it of items) {
  const file = path.join(dir, it.file);
  if (!existsSync(file)) { console.log(`✗ introuvable : ${file}`); missing++; continue; }
  it.size = (await stat(file)).size; total += it.size;
}
console.log(`${items.length} livres, ${mb(total)} au total${missing ? `, ${missing} fichier(s) introuvable(s)` : ""}.`);
if (dryRun) { for (const it of items) if (it.size) console.log(`  ${it.slug.padEnd(14)} ${mb(it.size).padStart(9)}  ${it.title.fr}`); process.exit(missing ? 1 : 0); }

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("NEXT_PUBLIC_SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY doivent être renseignées dans .env.local."); process.exit(1); }
const sb = createClient(url, key, { auth: { persistSession: false } });

// Fichiers déjà présents dans le bucket (pour ne pas renvoyer ce qui l'est déjà)
const { data: existing, error: listErr } = await sb.storage.from(BUCKET).list(FOLDER, { limit: 1000 });
if (listErr) { console.error(`Lecture du bucket « ${BUCKET} » impossible : ${listErr.message}`); process.exit(1); }
const sizes = new Map((existing ?? []).map((f) => [f.name, f.metadata?.size]));

// 2. Envoi et fiche
let ok = 0, failed = 0;
for (const it of items) {
  if (!it.size) continue;
  const objectPath = `${FOLDER}/${it.slug}.pdf`;
  try {
    if (sizes.get(`${it.slug}.pdf`) === it.size) {
      console.log(`= ${it.slug} : fichier déjà en ligne`);
    } else {
      process.stdout.write(`↑ ${it.slug} (${mb(it.size)})… `);
      const body = await readFile(path.join(dir, it.file));
      const { error } = await sb.storage.from(BUCKET).upload(objectPath, body, { contentType: "application/pdf", upsert: true });
      if (error) throw new Error(`${error.message}${it.size > 50 * 1048576 ? " — fichier de plus de 50 Mo : relevez la taille maximale dans Supabase › Storage › Settings (offre Pro)" : ""}`);
      console.log("envoyé");
    }
    const row = {
      slug: it.slug, kind: it.kind ?? manifest.defaults.kind, discipline_id: it.discipline_id ?? manifest.defaults.discipline_id,
      language: it.language ?? manifest.defaults.language, access: it.access ?? manifest.defaults.access,
      title: it.title, author: it.author, description: it.description, pages: it.pages ?? null,
      file_path: objectPath, is_published: true,
    };
    const { error: dbErr } = await sb.from("library_items").upsert(row, { onConflict: "slug" });
    if (dbErr) throw new Error(`fiche : ${dbErr.message}`);
    ok++;
  } catch (e) {
    console.log(`\n✗ ${it.slug} : ${e.message}`); failed++;
  }
}
console.log(`\nTerminé : ${ok} livre(s) en ligne${failed ? `, ${failed} échec(s) — relancez la commande pour réessayer` : ""}.`);
process.exit(failed ? 1 : 0);
