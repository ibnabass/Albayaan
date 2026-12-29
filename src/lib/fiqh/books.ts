import type { BookKey } from "./search";

type Book = {
  ar: string;
  author: { ar: string; fr: string; en: string };
  died: number;
  order: number;
  /** ouvrage en plusieurs tomes : le tome est indiqué dans les références */
  multiVol: boolean;
};

/** Les ouvrages du corpus (textes classiques ; introductions et notes des éditeurs retirées) */
export const BOOKS: Record<BookKey, Book> = {
  mudawwana: { ar: "المدونة الكبرى", author: { ar: "الإمام مالك بن أنس، رواية سحنون عن ابن القاسم", fr: "Imam Mālik ibn Anas, rapportée par Saḥnūn d'Ibn al-Qāsim", en: "Imam Mālik ibn Anas, transmitted by Saḥnūn from Ibn al-Qāsim" }, died: 179, order: 1, multiVol: true },
  tahdhib: { ar: "التهذيب في اختصار المدونة", author: { ar: "أبو سعيد البراذعي", fr: "Abū Saʿīd al-Barādhiʿī", en: "Abū Saʿīd al-Barādhiʿī" }, died: 430, order: 2, multiVol: true },
  nawadir: { ar: "النوادر والزيادات على ما في المدونة من غيرها من الأمهات", author: { ar: "ابن أبي زيد القيرواني", fr: "Ibn Abī Zayd al-Qayrawānī", en: "Ibn Abī Zayd al-Qayrawānī" }, died: 386, order: 3, multiVol: true },
  bayan: { ar: "البيان والتحصيل والشرح والتوجيه والتعليل في مسائل المستخرجة", author: { ar: "أبو الوليد ابن رشد الجد، على مستخرجة العتبي", fr: "Abū al-Walīd Ibn Rushd al-Jadd, sur la Mustakhraja d'al-ʿUtbī", en: "Abū al-Walīd Ibn Rushd al-Jadd, on al-ʿUtbī's Mustakhraja" }, died: 520, order: 4, multiVol: true },
  tafri: { ar: "التفريع في فقه الإمام مالك", author: { ar: "ابن الجلّاب البصري", fr: "Ibn al-Jallāb al-Baṣrī", en: "Ibn al-Jallāb al-Baṣrī" }, died: 378, order: 5, multiVol: false },
  talqin: { ar: "التلقين في الفقه المالكي", author: { ar: "القاضي عبد الوهاب البغدادي", fr: "al-Qāḍī ʿAbd al-Wahhāb al-Baghdādī", en: "al-Qāḍī ʿAbd al-Wahhāb al-Baghdādī" }, died: 422, order: 6, multiVol: false },
  uyun: { ar: "عيون الأدلة في مسائل الخلاف بين فقهاء الأمصار", author: { ar: "القاضي ابن القصار البغدادي", fr: "al-Qāḍī Ibn al-Qaṣṣār al-Baghdādī", en: "al-Qāḍī Ibn al-Qaṣṣār al-Baghdādī" }, died: 397, order: 7, multiVol: true },
  bughya: { ar: "بغية المقتصد شرح بداية المجتهد", author: { ar: "ابن رشد الحفيد، بشرح الشيخ محمد بن حمود الوائلي", fr: "Ibn Rushd al-Ḥafīd, commenté par cheikh Muḥammad b. Ḥammūd al-Wāʾilī", en: "Ibn Rushd al-Ḥafīd, with the commentary of Shaykh Muḥammad b. Ḥammūd al-Wāʾilī" }, died: 595, order: 8, multiVol: true },
};

/** Clés des livres dans l'ordre d'affichage */
export const BOOK_KEYS = (Object.keys(BOOKS) as BookKey[]).sort((a, b) => BOOKS[a].order - BOOKS[b].order);

/** Titre court (pour les menus et les références) */
export function shortTitle(k: BookKey) {
  return BOOKS[k].ar.split(/ (?:على|في مسائل|في اختصار|في الفقه|في فقه|والشرح) /)[0];
}

/** Référence lisible : « المدونة الكبرى، ج 1، ص 372 » */
export function refAr(p: { book: BookKey; vol: number; page: number; printed: number | null }) {
  return `${shortTitle(p.book)}${BOOKS[p.book].multiVol ? `، ج ${p.vol}` : ""}، ص ${p.printed ?? p.page}`;
}
