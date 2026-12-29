import "server-only";
/**
 * E-mails transactionnels : gabarit HTML trilingue (sens RTL pour l'arabe), aux couleurs de l'académie,
 * et envoi via l'API Resend (simple requête HTTPS, aucune dépendance).
 */
import type { Locale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { renderNotification, type NotificationKind } from "./types";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function renderEmail(kind: NotificationKind, data: Record<string, unknown>, link: string | null, locale: Locale, tz: string) {
  const t = getMessages(locale);
  const e = t.comm.email;
  const { title, body } = renderNotification({ kind, data }, t, locale, tz);
  // Communiqué : texte intégral dans l'e-mail
  const fullBody = kind === "communique" && data.excerpt && typeof data.excerpt === "object"
    ? ((data.excerpt as Record<string, string>)[locale] || (data.excerpt as Record<string, string>).fr || body) : body;
  const rtl = locale === "ar";
  const url = link ? `${env.siteUrl}/${locale}${link}` : `${env.siteUrl}/${locale}/espace`;
  const prefs = `${env.siteUrl}/${locale}/notifications#preferences`;
  const font = rtl ? "'Amiri','IBM Plex Sans Arabic',Tahoma,Arial,sans-serif" : "'Plus Jakarta Sans',Helvetica,Arial,sans-serif";
  const serif = rtl ? "'Amiri',Georgia,serif" : "'Playfair Display',Georgia,'Times New Roman',serif";
  const html = `<!DOCTYPE html><html lang="${locale}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#E9F0EB;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#E9F0EB;padding:32px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#F7FAF8;border:1px solid rgba(120,138,132,.45);border-radius:20px;overflow:hidden;">
<tr><td style="background:#0D4A3E;padding:22px 28px;text-align:center;">
  <div style="font-family:'Amiri',Georgia,serif;font-size:24px;color:#E6CF9C;line-height:1.2;">أكاديمية البيان</div>
  <div style="font-family:Georgia,serif;font-style:italic;font-size:13px;color:#FBF8F3;opacity:.85;letter-spacing:.5px;">Académie Al-Bayan</div>
</td></tr>
<tr><td style="padding:30px 30px 8px;font-family:${font};color:#1E201D;text-align:${rtl ? "right" : "left"};">
  <p style="margin:0 0 14px;font-size:15px;color:#6B6B63;">${esc(e.greeting)}</p>
  <h1 style="margin:0 0 12px;font-family:${serif};font-weight:400;font-size:24px;line-height:1.3;color:#0D4A3E;">${esc(title)}</h1>
  <p style="margin:0 0 24px;font-size:16px;line-height:1.65;white-space:pre-line;">${esc(fullBody)}</p>
  <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:#0D4A3E;">
    <a href="${esc(url)}" style="display:inline-block;padding:12px 26px;font-family:${font};font-size:15px;color:#FBF8F3;text-decoration:none;border-radius:999px;">${esc(e.open)}</a>
  </td></tr></table>
  <p style="margin:26px 0 0;font-size:14px;color:#6B6B63;">${esc(e.signature)}</p>
</td></tr>
<tr><td style="padding:18px 30px 26px;"><div style="height:1px;background:rgba(120,138,132,.45);"></div>
  <p style="margin:14px 0 0;font-family:${font};font-size:12px;line-height:1.6;color:#8A887F;text-align:center;">${esc(e.footer)}<br><a href="${esc(prefs)}" style="color:#9C7A35;">${esc(e.prefs)}</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = `${title}\n\n${fullBody}\n\n${e.open} : ${url}\n\n— ${e.signature}\n${e.prefs} : ${prefs}`;
  return { subject: title, html, text };
}

export async function sendEmail(to: string, m: { subject: string; html: string; text: string }) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.email.resendKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.email.from, to: [to], subject: m.subject, html: m.html, text: m.text, ...(env.email.replyTo ? { reply_to: env.email.replyTo } : {}) }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}
