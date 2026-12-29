import "server-only";
/**
 * Attestation PDF (A4 paysage) — charte « Manuscrit Contemporain ».
 * Le texte est mis en forme avec fontkit (ligatures et formes contextuelles de l'arabe, sens de lecture)
 * puis dessiné en contours vectoriels : rendu identique partout, y compris pour l'arabe.
 */
import fs from "node:fs";
import path from "node:path";
import { PDFDocument, rgb, type PDFPage, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";

type FKFont = ReturnType<typeof fontkit.create> & { layout: Function; unitsPerEm: number; hasGlyphForCodePoint: (c: number) => boolean };

const FONT_DIR = path.join(process.cwd(), "assets", "fonts");
let cache: Record<string, FKFont> | null = null;
function fonts() {
  if (!cache) {
    const load = (f: string) => fontkit.create(fs.readFileSync(path.join(FONT_DIR, f))) as unknown as FKFont;
    cache = {
      la: load("amiri-latin-400-normal.ttf"), laB: load("amiri-latin-700-normal.ttf"),
      ar: load("amiri-arabic-400-normal.ttf"), arB: load("amiri-arabic-700-normal.ttf"),
    };
  }
  return cache;
}

export const C = {
  parchment: rgb(0xf3 / 255, 0xf8 / 255, 0xf4 / 255), emerald: rgb(0x0d / 255, 0x4a / 255, 0x3e / 255),
  gold: rgb(0x6e / 255, 0x7d / 255, 0x78 / 255), ink: rgb(0x1e / 255, 0x20 / 255, 0x1d / 255), muted: rgb(0.42, 0.42, 0.39),
};

// ── Mise en forme bidirectionnelle minimale ────────────────────────────────
const isArabic = (c: number) => (c >= 0x0600 && c <= 0x06ff) || (c >= 0x0750 && c <= 0x077f) || (c >= 0xfb50 && c <= 0xfdff) || (c >= 0xfe70 && c <= 0xfeff);
const isStrongLatin = (ch: string) => /[0-9A-Za-zÀ-ɏḀ-ỿ%]/.test(ch);

type Run = { rtl: boolean; text: string };
function bidiRuns(text: string, baseRtl: boolean): Run[] {
  const chars = [...text];
  const dir = chars.map((ch) => (isArabic(ch.codePointAt(0)!) ? "R" : isStrongLatin(ch) ? "L" : "N"));
  // Les neutres prennent la direction de leurs voisins s'ils concordent, sinon la direction de base
  for (let i = 0; i < dir.length; i++) {
    if (dir[i] !== "N") continue;
    let j = i; while (j < dir.length && dir[j] === "N") j++;
    const prev = i > 0 ? dir[i - 1] : baseRtl ? "R" : "L";
    const next = j < dir.length ? dir[j] : baseRtl ? "R" : "L";
    const d = prev === next ? prev : baseRtl ? "R" : "L";
    for (let k = i; k < j; k++) dir[k] = d;
    i = j - 1;
  }
  const runs: Run[] = [];
  chars.forEach((ch, i) => {
    const rtl = dir[i] === "R";
    const last = runs[runs.length - 1];
    if (last && last.rtl === rtl) last.text += ch; else runs.push({ rtl, text: ch });
  });
  return baseRtl ? runs.reverse() : runs;
}

type Shaped = { width: number; draw: (page: PDFPage, x: number, y: number, color: RGB) => void };

/** Met en forme une ligne (police, taille, interlettrage) et renvoie sa largeur et une fonction de dessin */
export function shapeLine(text: string, size: number, opts: { bold?: boolean; rtl?: boolean; tracking?: number } = {}): Shaped {
  const F = fonts();
  // Dans chaque segment directionnel, on choisit la police caractère par caractère (repli sur la police latine
  // pour les signes absents de la police arabe : tirets, guillemets…), puis on met en forme chaque sous-segment.
  const parts = bidiRuns(text, Boolean(opts.rtl)).flatMap((r) => {
    const segs: { ar: boolean; text: string }[] = [];
    for (const ch of r.text) {
      const cp = ch.codePointAt(0)!;
      const ar = isArabic(cp) || (r.rtl && F.ar.hasGlyphForCodePoint(cp) && !isStrongLatin(ch));
      const last = segs[segs.length - 1];
      if (last && last.ar === ar) last.text += ch; else segs.push({ ar, text: ch });
    }
    const shaped = segs.map(({ ar, text: t }) => {
      const font = ar ? (opts.bold ? F.arB : F.ar) : (opts.bold ? F.laB : F.la);
      const run = font.layout(t) as { glyphs: { path: any }[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] };
      const s = size / font.unitsPerEm;
      const track = ar ? 0 : (opts.tracking ?? 0);
      let w = 0;
      const glyphs = run.glyphs.map((g, i) => {
        const p = run.positions[i];
        const item = { g, x: w + p.xOffset * s, y: p.yOffset * s };
        w += p.xAdvance * s + track;
        return item;
      });
      if (track && glyphs.length) w -= track;
      return { glyphs, s, w };
    });
    return r.rtl ? shaped.reverse() : shaped;
  });
  const width = parts.reduce((a, p) => a + p.w, 0);
  return {
    width,
    draw(page, x, y, color) {
      let cx = x;
      for (const p of parts) {
        for (const { g, x: gx, y: gy } of p.glyphs) {
          const d = g.path.scale(p.s, -p.s).toSVG();
          if (d) page.drawSvgPath(d, { x: cx + gx, y: y + gy, color, borderWidth: 0 });
        }
        cx += p.w;
      }
    },
  };
}

/** Dessine une ligne alignée (start/center/end selon le sens) ; réduit la taille si elle dépasse maxWidth */
export function line(page: PDFPage, text: string, o: { y: number; size: number; color?: RGB; bold?: boolean; rtl?: boolean; tracking?: number; align?: "center" | "left" | "right"; x?: number; maxWidth?: number }) {
  let size = o.size;
  let sh = shapeLine(text, size, o);
  while (o.maxWidth && sh.width > o.maxWidth && size > 8) { size -= 1; sh = shapeLine(text, size, o); }
  const pw = page.getWidth();
  const x = o.align === "left" ? (o.x ?? 0) : o.align === "right" ? (o.x ?? pw) - sh.width : (o.x ?? pw / 2) - sh.width / 2;
  sh.draw(page, x, o.y, o.color ?? C.ink);
  return sh.width;
}

/** Étoile à huit branches (khatam), centrée en (cx, cy) */
function khatam(page: PDFPage, cx: number, cy: number, r: number, color: RGB, width = 0.8) {
  const sq = (rot: number) => {
    const pts = [0, 1, 2, 3].map((i) => { const a = rot + (Math.PI / 2) * i; return `${(r * Math.cos(a)).toFixed(2)},${(-r * Math.sin(a)).toFixed(2)}`; });
    return `M${pts.join(" L")} Z`;
  };
  page.drawSvgPath(sq(Math.PI / 4), { x: cx, y: cy, borderColor: color, borderWidth: width });
  page.drawSvgPath(sq(0), { x: cx, y: cy, borderColor: color, borderWidth: width });
  page.drawCircle({ x: cx, y: cy, size: r * 0.28, borderColor: color, borderWidth: width });
}

export type CertificatePdfInput = {
  rtl: boolean;
  academyFr: string; academyAr: string;
  heading: string; subheading: string; certify: string; learner: string; completed: string; subject: string;
  mentionLine: string | null; dateLine: string; director: string; verifyTitle: string; verifyUrl: string; codeLine: string; serialLine: string;
  title: string;
};

export async function renderCertificatePdf(d: CertificatePdfInput) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(d.title); doc.setAuthor("Académie Al-Bayan"); doc.setSubject(`${d.learner} — ${d.subject}`); doc.setCreator("Académie Al-Bayan");
  doc.setKeywords([d.serialLine, d.codeLine]);
  const W = 842, H = 595;
  const page = doc.addPage([W, H]);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.parchment });

  // Cadres : filet émeraude extérieur, filet or intérieur, motifs d'angle
  page.drawRectangle({ x: 22, y: 22, width: W - 44, height: H - 44, borderColor: C.emerald, borderWidth: 1.4 });
  page.drawRectangle({ x: 30, y: 30, width: W - 60, height: H - 60, borderColor: C.gold, borderWidth: 0.6, opacity: 0, borderOpacity: 0.9 });
  for (const [x, y] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]]) {
    page.drawCircle({ x, y, size: 11, color: C.parchment });
    khatam(page, x, y, 9, C.gold, 0.7);
  }
  // Filigrane : grand khatam très léger au centre
  khatam(page, W / 2, H / 2 - 10, 170, rgb(0.86, 0.92, 0.88), 0.6);

  // Emblème : arche émeraude + khatam doré
  const ax = W / 2, ay = H - 118;
  page.drawSvgPath("M -21 58 L -21 30 C -21 13 -7 6 0 0 C 7 6 21 13 21 30 L 21 58 Z", { x: ax, y: ay + 60, color: C.emerald });
  khatam(page, ax, ay + 18, 8, C.gold, 0.9);

  const rtl = d.rtl;
  line(page, d.academyAr, { y: H - 142, size: 15, color: C.emerald, bold: true, rtl: true });
  line(page, d.academyFr.toUpperCase(), { y: H - 158, size: 8.5, color: C.gold, tracking: 2.2, bold: true });

  // Titre
  line(page, d.heading, { y: H - 208, size: rtl ? 40 : 44, color: C.emerald, rtl, bold: rtl });
  line(page, d.subheading, { y: H - 232, size: 14, color: C.gold, rtl, tracking: rtl ? 0 : 0.6 });

  // Corps
  line(page, d.certify, { y: H - 276, size: 14, color: C.muted, rtl });
  const nw = line(page, d.learner, { y: H - 318, size: 34, color: C.ink, bold: true, rtl, maxWidth: 560 });
  page.drawLine({ start: { x: W / 2 - Math.max(nw, 180) / 2 - 20, y: H - 330 }, end: { x: W / 2 + Math.max(nw, 180) / 2 + 20, y: H - 330 }, thickness: 0.7, color: C.gold });
  line(page, d.completed, { y: H - 360, size: 14, color: C.muted, rtl });
  line(page, d.subject, { y: H - 388, size: 19, color: C.emerald, bold: true, rtl, maxWidth: 640 });
  if (d.mentionLine) line(page, d.mentionLine, { y: H - 414, size: 13.5, color: C.ink, rtl });

  // Pied : date et signature d'un côté, QR code et vérification de l'autre
  const left = 70, right = W - 70;
  const sigX = rtl ? right : left, qrSide = rtl ? "left" : "right";
  line(page, d.dateLine, { y: 128, size: 12, color: C.ink, rtl, align: rtl ? "right" : "left", x: sigX });
  page.drawLine({ start: { x: rtl ? right - 190 : left, y: 92 }, end: { x: rtl ? right : left + 190, y: 92 }, thickness: 0.6, color: C.gold });
  line(page, d.director, { y: 76, size: 11, color: C.muted, rtl, align: rtl ? "right" : "left", x: sigX });

  const qr = QRCode.create(d.verifyUrl, { errorCorrectionLevel: "M" });
  const n = qr.modules.size, qs = 74, cell = qs / n;
  const qx = qrSide === "right" ? right - qs : left, qy = 60;
  page.drawRectangle({ x: qx - 5, y: qy - 5, width: qs + 10, height: qs + 10, color: rgb(1, 1, 1), borderColor: C.gold, borderWidth: 0.5 });
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (qr.modules.get(r, c)) page.drawRectangle({ x: qx + c * cell, y: qy + qs - (r + 1) * cell, width: cell + 0.05, height: cell + 0.05, color: C.emerald });
  }
  const tx = qrSide === "right" ? qx - 14 : qx + qs + 14;
  const al = qrSide === "right" ? "right" : "left";
  line(page, d.verifyTitle, { y: 120, size: 10.5, color: C.emerald, bold: true, rtl, align: al, x: tx });
  line(page, d.verifyUrl.replace(/^https?:\/\//, ""), { y: 104, size: 9, color: C.muted, align: al, x: tx });
  line(page, d.codeLine, { y: 88, size: 10, color: C.ink, rtl, align: al, x: tx, tracking: 0.4 });
  line(page, d.serialLine, { y: 72, size: 9, color: C.muted, rtl, align: al, x: tx });

  return doc.save();
}
