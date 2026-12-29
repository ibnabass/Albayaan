"use client";
/** Îlots interactifs : bouton « Rejoindre », signalement d'absence, appel de séance. */
import { useEffect, useState, useTransition } from "react";
import { Check, Info, Send, Video, X } from "lucide-react";
import type { Messages } from "@/i18n/messages";
import { ATTENDANCE, ATTENDANCE_TONE, type AttendanceStatus } from "@/lib/scheduling/types";
import { notifyAbsence } from "@/app/[locale]/espace/actions";
import { saveAttendance } from "@/app/[locale]/enseignant/actions";

const OPEN_BEFORE = 10 * 60_000;

/** Actif 10 min avant le début jusqu'à la fin ; le contrôle définitif est fait côté serveur (/api/sessions/[id]/join) */
export function JoinButton({ sessionId, startsAt, endsAt, label, soon, host = false, locale }: {
  sessionId: string; startsAt: string; endsAt: string; label: string; soon: string; host?: boolean; locale: string;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(id); }, []);
  const s = new Date(startsAt).getTime(), e = new Date(endsAt).getTime();
  if (now !== null && now > e) return null;
  const open = now !== null && now >= s - OPEN_BEFORE && now <= e;
  return open ? (
    <a href={`/api/sessions/${sessionId}/join?locale=${locale}${host ? "&host=1" : ""}`} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-gold px-2.5 py-1.5 text-[.74rem] font-semibold text-ink hover:bg-gold-300">
      <Video className="h-3.5 w-3.5" />{label}
    </a>
  ) : (
    <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[.7rem] text-ink-400 hairline"><Video className="h-3 w-3" />{soon}</span>
  );
}

export function AbsenceButton({ sessionId, startsAt, locale, t, already }: { sessionId: string; startsAt: string; locale: string; t: Messages; already?: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [state, setState] = useState<"idle" | "ok" | "demo" | "error">(already ? "ok" : "idle");
  const [pending, start] = useTransition();
  const [future, setFuture] = useState(false);
  useEffect(() => setFuture(new Date(startsAt).getTime() > Date.now()), [startsAt]);
  if (!future) return null;
  if (state === "ok" || state === "demo") return <p className="flex items-center gap-1 text-[.7rem] text-emerald"><Check className="h-3 w-3" />{t.learnerSchedule.sent}</p>;
  return open ? (
    <div className="space-y-1.5">
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} placeholder={t.learnerSchedule.reason} aria-label={t.learnerSchedule.reason}
        className="w-full rounded-lg bg-parchment px-2 py-1.5 text-[16px] outline-none hairline focus:border-emerald sm:text-[.76rem]" />
      <div className="flex gap-1.5">
        <button type="button" disabled={pending || reason.trim().length < 2} onClick={() => start(async () => setState((await notifyAbsence(sessionId, reason, locale)).status))}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald px-2 py-1.5 text-[.72rem] font-medium text-parchment disabled:opacity-40"><Send className="h-3 w-3 rtl:-scale-x-100" />{t.learnerSchedule.send}</button>
        <button type="button" onClick={() => setOpen(false)} aria-label="×" className="grid w-8 place-items-center rounded-lg hairline"><X className="h-3 w-3" /></button>
      </div>
      {state === "error" && <p className="text-[.7rem] text-[#9B3B2E]">{t.adminGroups.detail.error}</p>}
    </div>
  ) : (
    <button type="button" onClick={() => setOpen(true)} className="w-full rounded-lg px-2 py-1 text-[.7rem] text-ink-600 underline-offset-2 hover:underline">{t.learnerSchedule.notify}</button>
  );
}

/** Feuille d'appel */
export function RollCall({ sessionId, locale, t, members, initial, notices, joined, topic: initialTopic }: {
  sessionId: string; locale: string; t: Messages; members: { learner_id: string; name: string }[];
  initial: Record<string, { status: AttendanceStatus; note: string | null }>; notices: Record<string, string>; joined: string[]; topic: string;
}) {
  const [rows, setRows] = useState<Record<string, { status: AttendanceStatus | null; note: string }>>(() =>
    Object.fromEntries(members.map((m) => [m.learner_id, { status: initial[m.learner_id]?.status ?? (notices[m.learner_id] ? "excused" : null), note: initial[m.learner_id]?.note ?? notices[m.learner_id] ?? "" }])));
  const [topic, setTopic] = useState(initialTopic);
  const [state, setState] = useState<"idle" | "ok" | "demo" | "error">("idle");
  const [pending, start] = useTransition();
  const set = (id: string, p: Partial<{ status: AttendanceStatus; note: string }>) => { setState("idle"); setRows((r) => ({ ...r, [id]: { ...r[id], ...p } })); };
  const ts = t.teacherSpace;

  return (
    <div>
      <label className="block max-w-xl"><span className="mb-1.5 block text-[.85rem] text-ink-600">{ts.topic}</span>
        <input value={topic} onChange={(e) => { setTopic(e.target.value); setState("idle"); }} maxLength={200} className="w-full rounded-xl bg-parchment px-4 py-3 text-[16px] outline-none hairline focus:border-emerald" /></label>
      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="font-display text-[1.3rem] text-ink">{t.adminGroups.members}</h2>
        <button type="button" onClick={() => members.forEach((m) => !rows[m.learner_id].status && set(m.learner_id, { status: "present" }))} className="rounded-full px-4 py-2 text-[.82rem] font-medium text-emerald hairline hover:bg-emerald/5">{ts.allPresent}</button>
      </div>
      <ul className="mt-3 overflow-hidden rounded-[20px] bg-parchment hairline">
        {members.map((m) => {
          const r = rows[m.learner_id];
          return (
            <li key={m.learner_id} className="grid gap-3 p-4 hairline-b last:border-0 md:grid-cols-[1fr_auto]">
              <div>
                <p className="font-medium text-ink">{m.name}</p>
                <p className="mt-0.5 flex flex-wrap gap-x-3 text-[.76rem]">
                  {joined.includes(m.learner_id) && <span className="text-emerald">● {ts.joined}</span>}
                  {notices[m.learner_id] && <span className="text-gold-600"><Info className="me-1 inline h-3 w-3" />{ts.notices} : {notices[m.learner_id]}</span>}
                </p>
                <input value={r.note} onChange={(e) => set(m.learner_id, { note: e.target.value })} placeholder={ts.note} aria-label={`${ts.note} — ${m.name}`} maxLength={300}
                  className="mt-2 w-full max-w-md rounded-lg bg-parchment-100/60 px-3 py-1.5 text-[16px] outline-none hairline focus:border-emerald sm:text-[.82rem]" />
              </div>
              <div className="flex flex-wrap items-start gap-1.5" role="radiogroup" aria-label={m.name}>
                {ATTENDANCE.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={r.status === a} onClick={() => set(m.learner_id, { status: a })}
                    className={`rounded-full px-3 py-1.5 text-[.8rem] font-medium transition-all ${r.status === a ? ATTENDANCE_TONE[a] : "text-ink-600 hairline hover:bg-parchment-100"}`}>{t.sched.attendance[a]}</button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" disabled={pending} onClick={() => start(async () => {
          const entries = members.filter((m) => rows[m.learner_id].status).map((m) => ({ learner_id: m.learner_id, status: rows[m.learner_id].status!, note: rows[m.learner_id].note }));
          setState((await saveAttendance(sessionId, entries, topic, locale)).status);
        })} className="inline-flex items-center gap-2 rounded-full bg-emerald px-6 py-3.5 font-medium text-parchment shadow-leaf hover:bg-emerald-700 disabled:opacity-60"><Check className="h-4 w-4" />{ts.save}</button>
        <span aria-live="polite" className="text-[.88rem]">
          {state === "ok" && <span className="text-emerald">{ts.saved}</span>}
          {state === "demo" && <span className="text-gold-600">{t.sched.demo}</span>}
          {state === "error" && <span className="text-[#9B3B2E]">{t.adminGroups.detail.error}</span>}
        </span>
      </div>
    </div>
  );
}
