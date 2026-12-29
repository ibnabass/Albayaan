"use client";
import { useEffect } from "react";

/** Dernier recours (erreur dans la mise en page elle-même) : page autonome, sans dépendances. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = typeof window !== "undefined" ? window.location.pathname.split("/")[1] : "fr";
  const t = locale === "ar"
    ? { title: "حدث عطل غير متوقع", lead: "أُبلغ الفريق تلقائيًا.", retry: "إعادة المحاولة", dir: "rtl" }
    : locale === "en"
      ? { title: "Something went wrong", lead: "The team has been notified automatically.", retry: "Try again", dir: "ltr" }
      : { title: "Un incident est survenu", lead: "L'équipe a été prévenue automatiquement.", retry: "Réessayer", dir: "ltr" };
  useEffect(() => {
    fetch("/api/log", { method: "POST", headers: { "content-type": "application/json" }, keepalive: true,
      body: JSON.stringify({ message: `[global] ${error.message}`, digest: error.digest, path: window.location.pathname }) }).catch(() => {});
  }, [error]);
  return (
    <html lang={locale === "ar" || locale === "en" ? locale : "fr"} dir={t.dir}>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#E9F0EB", color: "#1E201D", fontFamily: "Georgia, serif", textAlign: "center", padding: 24 }}>
        <div>
          <div style={{ width: 96, height: 120, margin: "0 auto", background: "#0D4A3E", borderRadius: "48px 48px 8px 8px", border: "1px solid #A7B4AF" }} />
          <h1 style={{ fontWeight: 400, fontSize: "2rem", marginTop: 28 }}>{t.title}</h1>
          <p style={{ color: "#4A4C47", fontFamily: "system-ui, sans-serif" }}>{t.lead}</p>
          <button onClick={reset} style={{ marginTop: 20, background: "#0D4A3E", color: "#FBF8F3", border: 0, borderRadius: 999, padding: "12px 24px", fontSize: "1rem", cursor: "pointer" }}>{t.retry}</button>
          {error.digest && <p style={{ marginTop: 28, fontSize: ".8rem", color: "#5E605A", fontFamily: "monospace" }}>{error.digest}</p>}
        </div>
      </body>
    </html>
  );
}
