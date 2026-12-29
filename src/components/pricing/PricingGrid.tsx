/**
 * Page Tarifs — affichage public des formules lues en base.
 * Composant de présentation pur (aucune dépendance Next) : utilisé par la route /[locale]/tarifs et par l'aperçu.
 */
import { ArrowRight, BadgeCheck, Check, CreditCard, Landmark, Mail, Mic, RotateCcw, Sparkles } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Messages } from "@/i18n/messages";
import { formatPrice, groupCoursePlans, pick, type PricePlan } from "@/lib/pricing";
import { ArchLine, Flip, Khatam, Kicker, Seats } from "@/components/site/Ornaments";

type Props = {
  plans: PricePlan[];
  locale: Locale;
  t: Messages["pricing"];
  demoNote?: string;
  /** Aperçu uniquement : intercepte les liens au lieu d'ouvrir l'assistant d'inscription */
  onChoose?: (plan: PricePlan, method: "stripe" | "bank_transfer") => void;
};

const GLYPH = { group: "ج", pair: "ث", individual: "ف" } as const;

/** Choisir une formule ouvre l'assistant d'inscription, formule et moyen de paiement présélectionnés */
function CheckoutForm({ plan, locale, method, onChoose, className, children }: {
  plan: PricePlan; locale: Locale; method: "stripe" | "bank_transfer"; onChoose?: Props["onChoose"]; className: string; children: React.ReactNode;
}) {
  const href = `/${locale}/inscription?formule=${plan.code}${method === "bank_transfer" ? "&paiement=virement" : ""}`;
  return (
    <a href={href} className={className} onClick={onChoose ? (e) => { e.preventDefault(); onChoose(plan, method); } : undefined}>{children}</a>
  );
}

function Price({ plan, locale, t, big = true }: { plan: PricePlan; locale: Locale; t: Props["t"]; big?: boolean }) {
  if (plan.billing === "free") return <span className={big ? "font-display text-[2.6rem] leading-none" : "font-medium"}>{t.free}</span>;
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className={big ? "font-display text-[clamp(2.4rem,4vw,3.2rem)] leading-none tabular-nums" : "font-display text-[1.15rem]"} dir="ltr">{formatPrice(plan, locale)}</span>
      <span className={big ? "text-[.95rem] opacity-70" : "text-[.85rem] opacity-70"}>{t.billing[plan.billing]}</span>
    </span>
  );
}

export function PricingGrid({ plans, locale, t, demoNote, onChoose }: Props) {
  const groups = groupCoursePlans(plans);
  const free = plans.filter((p) => p.product !== "course" && p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const noteIcons = [CreditCard, Mail, RotateCcw, Landmark];

  return (
    <>
      {/* ── En-tête ── */}
      <section className="relative overflow-hidden pb-10 pt-14 lg:pt-20">
        <div className="zellige pointer-events-none absolute inset-0 opacity-[.07] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -top-40 start-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl rtl:translate-x-1/2" />
        <div className="relative mx-auto max-w-3xl px-5 text-center">
          <div className="flex justify-center"><Kicker>{t.kicker}</Kicker></div>
          <h1 className="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] font-medium leading-[1.06] tracking-[-.015em] text-ink">{t.title}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-ink-600">{t.lead}</p>
          {demoNote && <p className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-gold/10 px-4 py-2 text-[.8rem] text-gold-600 hairline"><Sparkles className="h-3.5 w-3.5" />{demoNote}</p>}
        </div>
      </section>

      {/* ── Formules de cours ── */}
      <section className="relative mx-auto max-w-[1240px] px-5 pb-16">
        <div className="grid items-stretch gap-6 lg:grid-cols-3">
          {groups.map(({ format, main, alternatives }) => {
            const hi = main.is_featured;
            return (
              <article key={format}
                className={`group arch-card relative flex flex-col overflow-hidden px-7 pb-8 pt-16 transition-all duration-500 hover:-translate-y-1 ${hi ? "bg-emerald text-parchment shadow-leaf lg:-mt-4 lg:pb-12" : "bg-parchment text-ink hairline hover:shadow-leaf"}`}>
                <span className={`arch-frame ${hi ? "!border-gold/55" : ""}`} />
                {hi && <div className="zellige-light pointer-events-none absolute inset-0 opacity-[.08]" />}
                <span aria-hidden="true" className={`pointer-events-none absolute -end-1 top-14 font-amiri text-[8rem] leading-none ${hi ? "text-gold/20" : "text-emerald/[.06]"}`}>{GLYPH[format]}</span>

                {hi && (
                  <span className="absolute start-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-3 py-1 text-[.72rem] font-semibold text-ink rtl:translate-x-1/2">{t.featured}</span>
                )}

                <div className="relative">
                  <div className={`flex items-center justify-between gap-3 ${hi ? "text-emerald-300" : "text-emerald"}`}>
                    <Seats format={format} />
                    <span className={`shrink-0 whitespace-nowrap font-display text-[1.05rem] italic ${hi ? "text-gold-300" : "text-gold-600"}`} dir="ltr">{t.ratio[format]}</span>
                  </div>
                  <p className={`mt-6 text-[.85rem] ${hi ? "text-gold-300" : "text-gold-600"}`}>{t.formats[format]}</p>
                  <h2 className="mt-1 font-display text-[1.75rem] leading-tight">{pick(main.label, locale)}</h2>
                  <p className={`mt-3 min-h-[3em] text-[.95rem] leading-relaxed ${hi ? "text-parchment/75" : "text-ink-600"}`}>{pick(main.description, locale)}</p>

                  <div className="mt-6 pt-6 hairline-t"><Price plan={main} locale={locale} t={t} /></div>

                  {alternatives.map((alt) => (
                    <div key={alt.id} className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 ${hi ? "bg-parchment/[.07]" : "bg-parchment-100"}`}>
                      <span className="text-[.88rem]"><span className="opacity-70">{t.orAlt} </span><Price plan={alt} locale={locale} t={t} big={false} /></span>
                      <CheckoutForm plan={alt} locale={locale} method="stripe" onChoose={onChoose}
                        className={`inline-flex items-center gap-1 text-[.82rem] font-medium ${hi ? "text-gold-300" : "text-emerald"} hover:underline`}>
                        {pick(alt.label, locale)}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} />
                      </CheckoutForm>
                    </div>
                  ))}

                  {main.features.length > 0 && (
                    <ul className="mt-6 space-y-2.5">
                      {main.features.map((f, i) => (
                        <li key={i} className={`flex items-start gap-2.5 text-[.92rem] ${hi ? "text-parchment/85" : "text-ink-600"}`}>
                          <Check className={`mt-0.5 h-4 w-4 shrink-0 ${hi ? "text-gold-300" : "text-gold-600"}`} />{pick(f, locale)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="relative mt-auto space-y-3 pt-8">
                  <CheckoutForm plan={main} locale={locale} method="stripe" onChoose={onChoose}
                    className={`group/btn flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 font-medium transition-all ${hi ? "bg-gold text-ink hover:bg-gold-300" : "bg-emerald text-parchment shadow-leaf hover:bg-emerald-700"}`}>
                    {t.choose}<ArrowRight className={`h-4 w-4 transition-transform group-hover/btn:translate-x-1 rtl:group-hover/btn:-translate-x-1 ${Flip}`} />
                  </CheckoutForm>
                  {main.allow_bank_transfer && (
                    <CheckoutForm plan={main} locale={locale} method="bank_transfer" onChoose={onChoose}
                      className={`flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-[.88rem] font-medium transition-colors ${hi ? "text-parchment/80 ring-1 ring-gold/40 hover:bg-parchment/5" : "text-emerald hairline hover:bg-emerald/5"}`}>
                      <Landmark className="h-4 w-4" />{t.bank}
                    </CheckoutForm>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* ── Toujours offert ── */}
      {free.length > 0 && (
        <section className="relative overflow-hidden bg-emerald-900 py-16 text-parchment">
          <div className="zellige pointer-events-none absolute inset-0 opacity-[.1]" />
          <div className="relative mx-auto max-w-[1240px] px-5">
            <Kicker light>{t.freeKicker}</Kicker>
            <div className="grid gap-6 md:grid-cols-2">
              {free.map((p) => {
                const Icon = p.product === "minbar" ? Mic : BadgeCheck;
                return (
                  <article key={p.id} className="relative flex items-center gap-5 overflow-hidden rounded-[24px] bg-parchment/[.05] p-6 hairline">
                    <span className="frame-gold" />
                    <div className="relative grid h-[92px] w-[76px] shrink-0 place-items-center arch bg-gold/15">
                      <ArchLine className="text-gold/60" inset={5} />
                      <Icon className="h-7 w-7 text-gold-300" />
                    </div>
                    <div className="relative min-w-0 flex-1">
                      <p className="font-display text-[1.5rem] leading-tight">{pick(p.label, locale)}</p>
                      <p className="mt-1 text-[.92rem] text-parchment/70">{pick(p.description, locale)}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <span className="rounded-full bg-gold px-3 py-1 text-[.78rem] font-semibold text-ink">{t.free}</span>
                        <a href={p.product === "minbar" ? `/${locale}/al-minbar#inscription` : `/${locale}/inscription`} className="ink-link inline-flex items-center gap-1.5 text-[.88rem] font-medium text-gold-300">{t.freeCta}<ArrowRight className={`h-3.5 w-3.5 ${Flip}`} /></a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ── Garanties ── */}
      <section className="mx-auto max-w-[1240px] px-5 py-14">
        <ul className="grid gap-px overflow-hidden rounded-[22px] bg-gold/25 sm:grid-cols-2 lg:grid-cols-4">
          {t.notes.map((n, i) => {
            const Icon = noteIcons[i] ?? Khatam;
            return (
              <li key={n} className="flex items-start gap-3 bg-parchment p-5 text-[.9rem] text-ink-600">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald/[.07] text-emerald"><Icon className="h-4 w-4" /></span>{n}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
