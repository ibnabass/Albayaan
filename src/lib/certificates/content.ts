import "server-only";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { env } from "@/lib/env";
import { formatDate, pick } from "@/lib/l10n";
import type { Certificate } from "@/lib/exams/types";
import type { CertificatePdfInput } from "./pdf";

export const verifyUrl = (c: Pick<Certificate, "verify_code">, locale: Locale) => `${env.siteUrl}/${locale}/verifier/${c.verify_code}`;

/** Intitulé de ce qui est attesté : « Fondamental — Fondamentaux des sciences islamiques » */
export function certificateSubject(c: Certificate, locale: Locale, t: Messages) {
  const program = c.program_title ? pick(c.program_title, locale) : "";
  const level = c.level_rank ? t.common.levels[c.level_rank - 1] : "";
  return [c.kind === "level" ? level : "", program].filter(Boolean).join(" — ") || (c.note ?? "");
}

export function certificatePdfInput(c: Certificate, locale: Locale, t: Messages): CertificatePdfInput {
  const k = t.certs, p = k.pdf;
  const heading = p.heading;
  const percent = c.percent === null ? "" : ` · ${new Intl.NumberFormat(locale === "ar" ? "en" : locale, { maximumFractionDigits: 1 }).format(c.percent)} %`;
  return {
    rtl: locale === "ar",
    academyFr: "Académie Al-Bayan", academyAr: "أكاديمية البيان",
    heading, subheading: p.sub[c.kind],
    certify: p.certify, learner: c.learner_name, completed: p.completed[c.kind],
    subject: certificateSubject(c, locale, t) + (c.kind !== "level" && c.note && c.program_title ? ` · ${c.note}` : ""),
    mentionLine: c.mention ? `${p.withMention} ${locale === "ar" ? k.mention[c.mention] : locale === "en" ? `“${k.mention[c.mention]}”` : `« ${k.mention[c.mention]} »`}${percent}` : null,
    dateLine: `${p.on} ${formatDate(c.issued_at, locale)}`, director: p.director,
    verifyTitle: p.verify, verifyUrl: verifyUrl(c, locale), codeLine: `${p.code} ${c.verify_code}`, serialLine: `${k.serial} ${c.serial}`,
    title: `${k.kind[c.kind]} — ${c.learner_name} — ${c.serial}`,
  };
}
