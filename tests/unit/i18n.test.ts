import { describe, expect, it } from "vitest";
import fr from "@/i18n/messages/fr.json";
import ar from "@/i18n/messages/ar.json";
import en from "@/i18n/messages/en.json";
import { LEGAL } from "@/content/legal";
import { ERRORS } from "@/i18n/errors";

const shape = (o: unknown, p = ""): string[] =>
  o && typeof o === "object" && !Array.isArray(o)
    ? Object.entries(o).flatMap(([k, v]) => shape(v, `${p}${k}.`))
    : [`${p.slice(0, -1)}${Array.isArray(o) ? `[${o.length}]` : ""}`];
const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("translations", () => {
  it("have the same keys in French, Arabic and English", () => {
    const f = shape(fr).sort();
    expect(shape(ar).sort()).toEqual(f);
    expect(shape(en).sort()).toEqual(f);
  });
  it("keep the same {placeholders} in every language", () => {
    const flat = (o: unknown, p = ""): [string, string][] =>
      typeof o === "string" ? [[p, o]] : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => flat(v, `${p}.${k}`)) : [];
    const A = new Map(flat(ar)), E = new Map(flat(en));
    for (const [k, v] of flat(fr)) {
      expect(placeholders(A.get(k) ?? ""), `ar ${k}`).toBe(placeholders(v));
      expect(placeholders(E.get(k) ?? ""), `en ${k}`).toBe(placeholders(v));
    }
  });
  it("legal pages have the same structure in every language", () => {
    for (const page of ["mentions", "privacy", "terms"] as const) {
      const ref = LEGAL.fr[page].sections.map((s) => s.p.length);
      expect(LEGAL.ar[page].sections.map((s) => s.p.length)).toEqual(ref);
      expect(LEGAL.en[page].sections.map((s) => s.p.length)).toEqual(ref);
      const ph = (l: "fr" | "ar" | "en") => LEGAL[l][page].sections.map((s) => s.p.map(placeholders).join("|")).join("/");
      expect(ph("ar")).toBe(ph("fr"));
      expect(ph("en")).toBe(ph("fr"));
    }
  });
  it("error screens are translated", () => {
    expect(Object.keys(ERRORS.ar)).toEqual(Object.keys(ERRORS.fr));
    expect(Object.keys(ERRORS.en)).toEqual(Object.keys(ERRORS.fr));
  });
});
