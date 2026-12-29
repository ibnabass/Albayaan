import { describe, expect, it } from "vitest";
import { normalizeArabic, stem, tokens } from "@/lib/fiqh/arabic";
import { toArabicQuery } from "@/lib/fiqh/glossary";
import { BOOK_KEYS, refAr } from "@/lib/fiqh/books";
import { buildIndex, deserializeIndex, search, serializeIndex, type Passage } from "@/lib/fiqh/search";

const P = (id: number, book: Passage["book"], text: string, chapter: string | null = null): Passage => ({ id, book, vol: 1, page: id + 1, printed: null, chapter, text });
const corpus = [
  P(0, "mudawwana", "قلت: أرأيت إن طلق امرأته ثلاثا في كلمة واحدة؟ قال: قال مالك: هي ثلاث ولا تحل له حتى تنكح زوجا غيره.", "كتاب الطلاق"),
  P(1, "talqin", "وعدة المطلقة الحرة ثلاثة قروء إن كانت ممن تحيض، والحامل عدتها وضع حملها.", "كتاب العدة"),
  P(2, "tahdhib", "ومن سها في صلاته بنقص سجد قبل السلام، ومن سها بزيادة سجد بعد السلام.", "كتاب الصلاة"),
  P(3, "tafri", "ولا زكاة في الحلي المتخذ للباس، وفيه الزكاة إن اتخذ للتجارة.", "كتاب الزكاة"),
];

describe("normalisation arabe", () => {
  it("retire voyelles et unifie les lettres", () => {
    expect(normalizeArabic("الصَّلَاةُ")).toBe("الصلاه");
    expect(normalizeArabic("أَإِآ ى ؤ ئ")).toBe("ااا ي و ي");
  });
  it("racinisation légère", () => {
    expect(stem("والطلاق")).toBe("طلاق");
    expect(tokens("بالزكاة")).toEqual(tokens("الزكاة"));
    expect(tokens("في الصلاة وفي الزكاة")).toEqual([...tokens("الصلاة"), ...tokens("زكاة")]);
  });
});

describe("glossaire", () => {
  it("traduit les mots français et anglais en termes du fiqh", () => {
    expect(toArabicQuery("Comment se passe le divorce ?")).toContain("الطلاق");
    expect(toArabicQuery("Quelle est la durée de l'idda ?")).toContain("العدة");
    expect(toArabicQuery("Is gold jewellery subject to zakat?")).toMatch(/الحلي.*|.*الزكاة/);
    expect(toArabicQuery("grande ablution")).toContain("الغسل");
    expect(toArabicQuery("grande ablution")).not.toContain("الوضوء");
  });
  it("garde la partie arabe d'une question", () => {
    expect(toArabicQuery("ما حكم الخلع")).toContain("الخلع");
  });
});

describe("recherche BM25", () => {
  const ix = buildIndex(corpus);
  it("trouve le bon passage", () => {
    expect(search(ix, "الطلاق ثلاثا في كلمة واحدة")[0].id).toBe(0);
    expect(search(ix, toArabicQuery("idda de la femme divorcée enceinte"))[0].id).toBe(1);
    expect(search(ix, "سجود السهو قبل السلام")[0].id).toBe(2);
    expect(search(ix, "زكاة الحلي")[0].id).toBe(3);
  });
  it("filtre par livre et limite par livre", () => {
    expect(search(ix, "الزكاة الطلاق الصلاة", { books: ["talqin"] }).every((h) => h.book === "talqin")).toBe(true);
    expect(search(ix, "")).toEqual([]);
  });
  it("l'index sérialisé donne les mêmes résultats", () => {
    const back = deserializeIndex(corpus, JSON.parse(JSON.stringify(serializeIndex(ix))));
    expect(search(back, "زكاة الحلي").map((h) => h.id)).toEqual(search(ix, "زكاة الحلي").map((h) => h.id));
  });
});

describe("livres", () => {
  it("huit livres, dans l'ordre d'affichage", () => {
    expect(BOOK_KEYS).toEqual(["mudawwana", "tahdhib", "nawadir", "bayan", "tafri", "talqin", "uyun", "bughya"]);
  });
  it("référence avec le tome pour les ouvrages en plusieurs tomes", () => {
    expect(refAr({ book: "nawadir", vol: 4, page: 120, printed: null })).toBe("النوادر والزيادات، ج 4، ص 120");
    expect(refAr({ book: "talqin", vol: 1, page: 33, printed: null })).toBe("التلقين، ص 33");
  });
});
