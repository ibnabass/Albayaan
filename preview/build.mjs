// Construit un fichier HTML autonome pour l'aperçu (hors Next.js) : node preview/build.mjs
import { build } from "esbuild";
import { execSync } from "child_process";
import fs from "fs";

fs.mkdirSync("preview/dist", { recursive: true });
await build({
  entryPoints: ["preview/main.tsx"], bundle: true, minify: true, outfile: "preview/dist/app.js",
  jsx: "automatic", tsconfig: "tsconfig.json", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning",
});
execSync('npx tailwindcss -c tailwind.config.ts -i src/app/globals.css -o preview/dist/app.css --minify --content "./src/**/*.{ts,tsx,js,jsx},./preview/**/*.tsx"', { stdio: "inherit" });
const js = fs.readFileSync("preview/dist/app.js", "utf8").replace(/<\/script/gi, "<\\/script");
const css = fs.readFileSync("preview/dist/app.css", "utf8");
fs.writeFileSync("preview/dist/index.html", `<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Al-Bayan — Tarifs & administration</title>
<meta name="claude:search" content="Aperçu interactif de la page Tarifs publique et de l'écran Administration › Tarifs de l'Académie Al-Bayan. On compare les formules collectif, binôme et individuel, et l'administrateur modifie montants, devises, intitulés trilingues et visibilité avec un aperçu en direct. Style manuscrit contemporain parchemin, émeraude et or, en français, arabe RTL et anglais. Pricing page, admin pricing editor.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Playfair+Display:ital,wght@0,400..700;1,400..700&family=Plus+Jakarta+Sans:wght@400..700&display=swap" rel="stylesheet">
<style>${css}</style>
</head>
<body>
<div id="root"><div style="min-height:100vh;display:grid;place-items:center;background:#FBF8F3;color:#0D4A3E;font:28px Amiri,serif">أكاديمية البيان</div></div>
<script>${js}</script>
</body>
</html>`);
console.log("preview ok");
