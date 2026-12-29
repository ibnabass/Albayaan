"use client";
/** Installer l'application : bouton natif (Android, Chrome, Edge) ou étapes guidées (iPhone, autres navigateurs) */
import { useEffect, useState } from "react";
import { Check, Download, MoreVertical, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { platform, useInstall } from "./pwa";

export type InstallLabels = {
  title: string; lead: string; install: string; installed: string; done: string; later: string;
  ios: { title: string; steps: string[] }; android: { title: string; steps: string[] }; desktop: { title: string; steps: string[] };
  scan: string; bannerTitle: string; bannerLead: string;
};

const STEP_ICONS = { ios: [Smartphone, Share, PlusSquare], android: [Smartphone, MoreVertical, Download], desktop: [Smartphone, Download, Check] } as const;

function Steps({ list, kind }: { list: string[]; kind: keyof typeof STEP_ICONS }) {
  return (
    <ol className="mt-3 space-y-2.5">
      {list.map((s, i) => {
        const Icon = STEP_ICONS[kind][i] ?? Check;
        return (
          <li key={i} className="flex items-start gap-3 text-[.92rem] leading-snug text-ink-600">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald/[.08] text-emerald"><Icon className="h-4 w-4" /></span>
            <span className="pt-1.5"><span className="me-1.5 font-display text-gold-600 tabular-nums">{i + 1}.</span>{s}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Carte complète (page « Application ») */
export function InstallCard({ labels, qrSvg }: { labels: InstallLabels; qrSvg?: string }) {
  const { canPrompt, installed, ready, prompt } = useInstall();
  const [p, setP] = useState<"ios" | "android" | "desktop">("desktop");
  useEffect(() => setP(platform()), []);
  if (!ready) return <div className="h-48 animate-pulse rounded-[24px] bg-parchment-100" />;
  if (installed) return <p className="flex items-center gap-3 rounded-[24px] bg-emerald/[.07] p-6 text-emerald"><Check className="h-5 w-5" />{labels.installed}</p>;
  const howto = labels[p];
  return (
    <div className="grid gap-6 rounded-[24px] bg-parchment p-6 hairline sm:p-8 md:grid-cols-[1fr_auto]">
      <div>
        <h3 className="font-display text-[1.35rem] text-ink">{canPrompt ? labels.title : howto.title}</h3>
        {canPrompt ? (
          <>
            <p className="mt-2 text-[.92rem] text-ink-600">{labels.lead}</p>
            <button onClick={() => void prompt()} className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700"><Download className="h-4 w-4" />{labels.install}</button>
          </>
        ) : <Steps list={howto.steps} kind={p} />}
      </div>
      {p === "desktop" && qrSvg && (
        <figure className="mx-auto text-center">
          <div className="w-[150px] rounded-2xl bg-white p-3 hairline" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          <figcaption className="mt-2 max-w-[150px] text-[.78rem] text-ink-400">{labels.scan}</figcaption>
        </figure>
      )}
    </div>
  );
}

/** Bandeau discret dans l'espace (téléphone uniquement, masquable) */
export function InstallBanner({ labels, href }: { labels: InstallLabels; href: string }) {
  const { canPrompt, installed, ready, prompt } = useInstall();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { try { setHidden(localStorage.getItem("albayan-install-banner") === "0"); } catch { setHidden(false); } }, []);
  if (!ready || installed || hidden) return null;
  const close = () => { setHidden(true); try { localStorage.setItem("albayan-install-banner", "0"); } catch { /* navigation privée */ } };
  return (
    <div className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-[22px] bg-emerald p-4 pe-12 text-parchment md:hidden">
      <div className="zellige pointer-events-none absolute inset-0 opacity-[.08]" />
      <img src="/icons/icon-192.png" alt="" width={48} height={48} className="relative h-12 w-12 rounded-xl ring-1 ring-gold/40" />
      <div className="relative min-w-0 flex-1">
        <p className="font-display text-[1.05rem] text-gold-300">{labels.bannerTitle}</p>
        <p className="text-[.8rem] text-parchment/80">{labels.bannerLead}</p>
      </div>
      {canPrompt
        ? <button onClick={() => void prompt()} className="relative shrink-0 rounded-full bg-gold px-4 py-2 text-[.82rem] font-medium text-ink">{labels.install}</button>
        : <a href={href} className="relative shrink-0 rounded-full bg-gold px-4 py-2 text-[.82rem] font-medium text-ink">{labels.install}</a>}
      <button onClick={close} aria-label={labels.later} className="absolute end-2 top-2 grid h-8 w-8 place-items-center rounded-full text-parchment/70 hover:bg-parchment/10"><X className="h-4 w-4" /></button>
    </div>
  );
}
