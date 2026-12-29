"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { localeFromPath } from "@/i18n/errors";
import { ErrorScreen } from "@/components/errors/ErrorScreen";

/** Erreur dans une page : écran dans la charte + signalement au journal (/api/log) */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const path = usePathname();
  useEffect(() => {
    // Les erreurs serveur sont déjà journalisées (digest) ; on ajoute le contexte du navigateur
    fetch("/api/log", {
      method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: error.message, digest: error.digest, path, stack: error.digest ? undefined : error.stack?.slice(0, 6000) }),
    }).catch(() => {});
  }, [error, path]);
  return <ErrorScreen locale={localeFromPath(path)} kind="500" digest={error.digest} onRetry={reset} />;
}
