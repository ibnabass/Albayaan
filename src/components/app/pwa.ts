"use client";
/** État partagé de l'application installable : invite d'installation, mode autonome, plateforme */
import { useSyncExternalStore } from "react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let deferred: BIPEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function capturePrompt(e: Event) { e.preventDefault(); deferred = e as BIPEvent; emit(); }
export function markInstalled() { installedNow = true; deferred = null; emit(); }

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
export function platform(): "ios" | "android" | "desktop" {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

type Snapshot = { canPrompt: boolean; installed: boolean; ready: boolean };
let snap: Snapshot = { canPrompt: false, installed: false, ready: false };
function read(): Snapshot {
  const next = { canPrompt: Boolean(deferred), installed: installedNow || isStandalone(), ready: true };
  if (next.canPrompt !== snap.canPrompt || next.installed !== snap.installed || !snap.ready) snap = next;
  return snap;
}
const server: Snapshot = { canPrompt: false, installed: false, ready: false };

export function useInstall() {
  const s = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => server);
  return {
    ...s,
    async prompt() {
      if (!deferred) return false;
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      deferred = null; emit();
      return outcome === "accepted";
    },
  };
}

/** Clé publique VAPID (base64url) → Uint8Array attendu par pushManager.subscribe */
export function vapidKey(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
