import type { Locale } from "./config";

/** Textes des écrans d'erreur (légers : chargés côté navigateur sans le reste des traductions) */
export const ERRORS: Record<Locale, {
  brand: string; nfKicker: string; nfTitle: string; nfLead: string; home: string; programs: string; contact: string;
  errKicker: string; errTitle: string; errLead: string; retry: string; ref: string;
}> = {
  fr: {
    brand: "Académie Al-Bayan",
    nfKicker: "Erreur 404", nfTitle: "Cette page est introuvable", nfLead: "Le lien est peut-être ancien, ou la page a été déplacée. Reprenons depuis un chemin connu.",
    home: "Retour à l'accueil", programs: "Voir les formations", contact: "Nous écrire",
    errKicker: "Incident", errTitle: "Un incident est survenu", errLead: "L'équipe a été prévenue automatiquement. Vous pouvez réessayer dans un instant.",
    retry: "Réessayer", ref: "Référence",
  },
  ar: {
    brand: "أكاديمية البيان",
    nfKicker: "خطأ 404", nfTitle: "هذه الصفحة غير موجودة", nfLead: "ربما الرابط قديم أو نُقلت الصفحة. لنعد من طريق معروف.",
    home: "العودة إلى الرئيسية", programs: "تصفّح البرامج", contact: "راسلنا",
    errKicker: "عطل", errTitle: "حدث عطل غير متوقع", errLead: "أُبلغ الفريق تلقائيًا. يمكنك إعادة المحاولة بعد قليل.",
    retry: "إعادة المحاولة", ref: "المرجع",
  },
  en: {
    brand: "Al-Bayan Academy",
    nfKicker: "Error 404", nfTitle: "This page cannot be found", nfLead: "The link may be outdated, or the page has moved. Let's start again from a known path.",
    home: "Back to home", programs: "Browse programmes", contact: "Contact us",
    errKicker: "Incident", errTitle: "Something went wrong", errLead: "The team has been notified automatically. Please try again in a moment.",
    retry: "Try again", ref: "Reference",
  },
};

export const localeFromPath = (path: string | null | undefined): Locale => {
  const l = (path ?? "").split("/")[1];
  return l === "ar" || l === "en" ? l : "fr";
};
