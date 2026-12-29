"use client";
/** Déconnexion : retire l'abonnement push de cet appareil et vide les pages personnelles gardées hors ligne */
import { LogOut } from "lucide-react";

async function cleanDevice() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
      await sub.unsubscribe();
    }
    reg?.active?.postMessage("CLEAR_PRIVATE");
    if ("caches" in window) await Promise.all([caches.delete("private")]);
  } catch { /* la déconnexion se fait quand même */ }
}

export function SignOutButton({ locale, label, className, iconOnly = false }: { locale: string; label: string; className?: string; iconOnly?: boolean }) {
  return (
    <form action="/auth/signout" method="post" onSubmit={async (e) => {
      const form = e.currentTarget;
      if (form.dataset.clean === "1") return;
      e.preventDefault();
      await cleanDevice();
      form.dataset.clean = "1";
      form.submit();
    }}>
      <input type="hidden" name="locale" value={locale} />
      <button className={className} title={label} aria-label={iconOnly ? label : undefined}>
        <LogOut className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />{!iconOnly && <span>{label}</span>}
      </button>
    </form>
  );
}
