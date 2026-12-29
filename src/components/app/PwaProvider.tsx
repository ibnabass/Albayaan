"use client";
/** Enregistre le service worker, capte l'invite d'installation et propose les mises à jour */
import { useEffect, useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { capturePrompt, markInstalled } from "./pwa";

let updating = false, reloading = false;

export function PwaProvider({ labels }: { labels: { update: string; reload: string; close: string } }) {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    window.addEventListener("beforeinstallprompt", capturePrompt);
    window.addEventListener("appinstalled", markInstalled);
    const enabled = process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SW_DEV === "1";
    if (enabled && "serviceWorker" in navigator) {
      // Rechargement uniquement après « Mettre à jour » (pas lors de la toute première installation)
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (updating && !reloading) { reloading = true; window.location.reload(); } });
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).then((reg) => {
        // Une version plus récente attend déjà, ou arrive pendant la visite
        if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          nw?.addEventListener("statechange", () => { if (nw.state === "installed" && navigator.serviceWorker.controller) setWaiting(nw); });
        });
        // Vérifie les mises à jour quand l'application revient au premier plan
        const check = () => { if (document.visibilityState === "visible") reg.update().catch(() => undefined); };
        document.addEventListener("visibilitychange", check);
      }).catch(() => undefined);
    }
    return () => { window.removeEventListener("beforeinstallprompt", capturePrompt); window.removeEventListener("appinstalled", markInstalled); };
  }, []);

  if (!waiting) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-emerald-900 p-3 ps-4 text-parchment shadow-leaf ring-1 ring-gold/40 md:bottom-6">
      <RefreshCw className="h-4 w-4 shrink-0 text-gold-300" />
      <p className="flex-1 text-[.88rem]">{labels.update}</p>
      <button onClick={() => { updating = true; waiting.postMessage("SKIP_WAITING"); }} className="rounded-full bg-gold px-4 py-2 text-[.84rem] font-medium text-ink">{labels.reload}</button>
      <button onClick={() => setWaiting(null)} aria-label={labels.close} className="grid h-8 w-8 place-items-center rounded-full text-parchment/70 hover:bg-parchment/10"><X className="h-4 w-4" /></button>
    </div>
  );
}
