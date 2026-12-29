"use client";
import { usePathname } from "next/navigation";
import { localeFromPath } from "@/i18n/errors";
import { ErrorScreen } from "@/components/errors/ErrorScreen";

export default function NotFound() {
  return <ErrorScreen locale={localeFromPath(usePathname())} kind="404" />;
}
