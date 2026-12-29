import { notFound } from "next/navigation";

/** Toute adresse inconnue sous /fr, /ar, /en → page 404 dans la charte ([locale]/not-found.tsx) */
export default function CatchAll() {
  notFound();
}
