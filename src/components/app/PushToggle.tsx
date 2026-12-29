"use client";
/** Activer / couper les notifications sur cet appareil (Web Push) */
import { useEffect, useState } from "react";
import { BellOff, BellRing, Check, Info, Send, Smartphone } from "lucide-react";
import { platform, isStandalone, vapidKey } from "./pwa";

export type PushLabels = {
  title: string; lead: string; enable: string; disable: string; on: string; test: string; testSent: string;
  unsupported: string; iosInstall: string; denied: string; error: string; demo: string; notConfigured: string;
};
type State = "loading" | "unsupported" | "ios" | "denied" | "off" | "on" | "demo" | "unconfigured";

export function PushToggle({ locale, publicKey, demo, labels }: { locale: string; publicKey: string; demo: boolean; labels: PushLabels }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setState(platform() === "ios" && !isStandalone() ? "ios" : "unsupported"); return;
      }
      if (demo) { setState("demo"); return; }
      if (!publicKey) { setState("unconfigured"); return; }
      if (Notification.permission === "denied") { setState("denied"); return; }
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, [demo, publicKey]);

  async function enable() {
    setBusy(true); setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState(perm === "denied" ? "denied" : "off"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey(publicKey) });
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), locale }) });
      if (!res.ok) { await sub.unsubscribe(); throw new Error(String(res.status)); }
      setState("on");
    } catch { setMsg(labels.error); } finally { setBusy(false); }
  }
  async function disable() {
    setBusy(true); setMsg(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("off");
    } finally { setBusy(false); }
  }
  async function test() {
    setBusy(true);
    const r = await fetch("/api/push/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ locale }) }).catch(() => null);
    setMsg(r?.ok ? labels.testSent : labels.error); setBusy(false);
  }

  const note = { unsupported: labels.unsupported, ios: labels.iosInstall, denied: labels.denied, demo: labels.demo, unconfigured: labels.notConfigured } as Partial<Record<State, string>>;
  return (
    <section className="rounded-[24px] bg-emerald p-6 text-parchment">
      <h2 className="flex items-center gap-2 font-display text-[1.25rem] text-gold-300"><Smartphone className="h-5 w-5" />{labels.title}</h2>
      <p className="mt-1.5 text-[.86rem] leading-relaxed text-parchment/80">{labels.lead}</p>
      {state === "loading" && <div className="mt-4 h-11 w-48 animate-pulse rounded-full bg-parchment/10" />}
      {note[state] && <p className="mt-4 flex items-start gap-2 rounded-xl bg-parchment/10 p-3 text-[.84rem] text-parchment/90"><Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" />{note[state]}</p>}
      {state === "off" && (
        <button disabled={busy} onClick={enable} className="mt-4 inline-flex items-center gap-2 rounded-full bg-gold px-5 py-3 text-[.9rem] font-medium text-ink disabled:opacity-60"><BellRing className="h-4 w-4" />{labels.enable}</button>
      )}
      {state === "on" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-parchment/10 px-4 py-2 text-[.86rem]"><Check className="h-4 w-4 text-gold-300" />{labels.on}</span>
          <button disabled={busy} onClick={test} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.84rem] text-parchment ring-1 ring-parchment/30 hover:bg-parchment/10"><Send className="h-4 w-4 rtl:-scale-x-100" />{labels.test}</button>
          <button disabled={busy} onClick={disable} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[.84rem] text-parchment/80 hover:bg-parchment/10"><BellOff className="h-4 w-4" />{labels.disable}</button>
        </div>
      )}
      {msg && <p role="status" className="mt-3 text-[.84rem] text-gold-300">{msg}</p>}
    </section>
  );
}
