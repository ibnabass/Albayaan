import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "@/lib/csv";
import { safeInternalPath } from "@/lib/urls";

describe("CSV", () => {
  it("adds the BOM, uses ; and CRLF", () => {
    const out = toCsv([{ a: 1, b: "x" }, { a: 2, b: "y" }], ["a", "b"]);
    expect(out.startsWith("\uFEFFa;b\r\n1;x\r\n2;y")).toBe(true);
  });
  it("neutralises formulas (CSV injection)", () => {
    for (const s of ["=HYPERLINK(\"x\")", "+1", "-2+3", "@SUM(A1)", "\tcmd", "\rcmd"]) expect(csvCell(s).replace(/^"/, "").startsWith("'")).toBe(true);
  });
  it("quotes separators, quotes and new lines", () => {
    expect(csvCell("a;b")).toBe('"a;b"');
    expect(csvCell('il a dit "oui"')).toBe('"il a dit ""oui"""');
    expect(csvCell("l1\nl2")).toBe('"l1\nl2"');
  });
  it("serialises empty values and objects", () => {
    expect(csvCell(null)).toBe("");
    expect(csvCell({ fr: "Arabe" })).toBe('"{""fr"":""Arabe""}"');
  });
});

describe("safe redirects", () => {
  it("keeps internal paths", () => {
    expect(safeInternalPath("/fr/espace", "/fr")).toBe("/fr/espace");
    expect(safeInternalPath("/ar/messages?c=1#m", "/ar")).toBe("/ar/messages?c=1#m");
  });
  it("rejects external and tricky destinations", () => {
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "evil.com", "", "/fr\\..\\evil", "/\u0000x"]) {
      expect(safeInternalPath(bad, "/fr")).toBe("/fr");
    }
  });
});
