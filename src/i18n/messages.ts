import fr from "./messages/fr.json";
import ar from "./messages/ar.json";
import en from "./messages/en.json";
import type { Locale } from "./config";

export type Messages = typeof fr;
const all: Record<Locale, Messages> = { fr, ar, en };
export const getMessages = (l: Locale): Messages => all[l] ?? fr;
