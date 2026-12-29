/**
 * Référence de l'école malikite du calculateur :
 * « al-Kawkab al-Munīr li-layl al-farāʾiḍ » (الكوكب المنير ليل الفرائض), poème de Seydi El Hadji Malick Sy (رضي الله عنه),
 * 149 vers de rajaz, imprimé à Tunis en 1908.
 *
 * Vers relevés dans : El Hadji Malick Diop, « Étude analytique du poème al-Kawkab al-Munīr de Cheikh El Hadji Malick Sy »,
 * mémoire de master, FASTEF, Université Cheikh Anta Diop de Dakar, 2018 (dir. Abdou Malal Diop).
 * Orthographe reprise du mémoire (ex. « الطّرطوس » pour al-Ṭurṭūshī) : à vérifier sur l'édition imprimée avant mise en ligne.
 * Les points de suspension marquent un hémistiche que le mémoire ne cite pas.
 *
 * Chaque vers = deux hémistiches.
 */
import type { Exclusion, Reason, Result } from "./engine";

export type Verse = [string, string];

export const KAWKAB = {
  title: "الكوكب المنير ليل الفرائض",
  author: "الشيخ الحاج مالك سي",
  opening: [
    ["قال الفقير المالكيّ مالك", "أعانه ربّ البرايا المالك"],
    ["الحمد لله المميت القابض", "الوارث المقدّر الفرائض"],
  ] as Verse[],
};

const V = {
  half: [["فالنّصف للبنت وبنت الابن إن", "لم يك بنت الصّلب أو زوج يعن"], ["أخت شقيقة وأخت لأب", "إن لم تكن شقيقة في المطلب"]],
  quarter: [["الرّبع لاثنين كزوج بولد", "وزوجة فصاعدا فقد الولد"]],
  eighth: [["والثّمن للزّوجة أو زوجات بولد", "…"]],
  thirdMother: [["…", "للأمّ ثلث ياتي"]],
  thirdRest: [["وثلث ما بقي بوالدين", "أحد زوجين بدون مين"]],
  thirdUterine: [["وهكذا الاثنان أو أكثر من", "أولادها الثّلث لهم فلتستبن"]],
  twoThirds: [["من تستحقّ النّصف من تفرّد", "فقل لها الثّلثان بالتّعدّد"]],
  sixthParents: [["والسّدس للأب وأمّ إن حصل", "ابن أو ابنه وإن كان نزل"]],
  sixthGrandmother: [["كذاك جدّة إذا ما انفردت", "إن كانت اخرى شاركت من وجدت"]],
  sixthSonsDaughter: [["كذاك بنت الابن أو أكثر إن", "كانت هناك بنت صلب تعتلن"]],
  sixthPatSister: [["أخت فصاعدا لأبّ مع ما", "شقيقة بلا خلاف علما"]],
  sixthUterineGrandfather: [["وواحد من ولد الأمّ وجد", "ابنا أو ابن الابن حيثما وجد"]],
  grandfather: [["والجدّ من توريثه أحوال", "سدس وقد مرّ له المثال"], ["له مع الإخوة ثمّ الأخوات", "للأب أو من جهتين في الثّبات"], ["الخير من ثلث أو المقاسمه", "وثالث الأحوال في المناظمه"]],
  grandfatherWithFixed: [["سدس وثلث الباق أو مقاسمة", "إن معهما ذو قسمة ملازمة"]],
  muadda: [["بغيره الشّقيق يستعين", "ينزع ما حاز به المعين"], ["مثل استعانة شقيقة لما", "لها بفقد الجدّ فلتعلما"]],
  akdariyya: [["وليس في سوى الأكدريّة", "معه لأخت قسمة جليّة"]],
  malikiyya: [["لو كان في محلّه أخ لأب", "ومعه الإخوة للأمّ هرب"]],
  residue: [["والعاصب الأب إذا ما انفردا", "والجدّ والابن ومن قد ولدا"], ["أخذ جميع المال للمنفرد", "منهم أو الباقي بلا تحيّد"]],
  doubleMale: [["إن الذّكور والإناث اجتمعوا", "فضعّف الذّكور يا مستمع"]],
  emptyResidue: [["ومن يكن ميراثه التّعصيب", "إن فني المال له التّخييب"]],
  mushtaraka: [["غير الأخ الشّقيق مع أولاد", "أمّ فيحتوون ثلثا بادي"], ["لو كان للأب فلا يذوقون", "شيئا بذي خالفه الشّقيق"]],
  treasury: [["من وارث الأموال بيت المال", "إن الإمام كان ذا اعتدال"], ["وشيخنا الطّرطوس ذاك ذكر", "وهو الذي يختاره من بصرا"], ["إن لم يكن عدلا ذوو الأرحام", "أولى به بعد ذوي السّهام"]],
  blockedDescendants: [["بالابن فرع الابن في التّحجّب", "أمّا انحجاب الجدّ يعزى للأب"], ["إذ كلّ من أدلى بشخص يحجب", "لدى حضور من إليه ينسب"]],
  blockedSiblings: [["ويحجب الإخوة مطلقا بأب", "وابن أو ابن ابنه حجابا قد رتب"]],
  blockedPatBrother: [["أخ شقيق حاجب أخ لأب", "وابن شقيق ابن غيره حجب"], ["إنّ الشّقيقة التي كالعاصب", "مثل الشّقيق في حجاب الرّاتب"]],
  blockedSonsDaughters: [["وواحد من ولد صلب ذكر", "حجب بنات الابن منه يذكر"], ["ثنتان أو أكثر من بنات", "إن لم يك الذّكر ذا ثبات"]],
  blockedGrandmothers: [["بالأمّ قد حجبت الجدّات", "وجدّة حيث لها الثّبات"], ["من جهة الأب به قد حجبت", "هنا انتهاء حجب حرمان ثبت"]],
  blockedUncles: [["وببني الإخوة عمّ يحجب", "وحاجبيهم عداك الكرب"]],
} satisfies Record<string, Verse[]>;

const BY_REASON: Partial<Record<Reason, Verse[]>> = {
  husband_half: V.half, daughter_half: V.half, sonsDaughter_half: V.half, sister_half: V.half,
  husband_quarter: V.quarter, wife_quarter: V.quarter, wife_eighth: V.eighth,
  mother_third: V.thirdMother, mother_umariyya: V.thirdRest, uterine_third: V.thirdUterine,
  daughters_two_thirds: V.twoThirds, sonsDaughters_two_thirds: V.twoThirds, sisters_two_thirds: V.twoThirds,
  mother_sixth: V.sixthParents, father_sixth: V.sixthParents, father_sixth_residue: V.sixthParents,
  grandmother_sixth: V.sixthGrandmother, sonsDaughter_sixth: V.sixthSonsDaughter, patSister_sixth: V.sixthPatSister,
  uterine_sixth: V.sixthUterineGrandfather, grandfather_sixth: V.sixthUterineGrandfather, grandfather_sixth_residue: V.sixthUterineGrandfather,
  grandfather_muqasama: V.grandfather, grandfather_third: V.grandfather,
  grandfather_third_rest: V.grandfatherWithFixed, grandfather_min_sixth: V.grandfatherWithFixed,
  muadda: V.muadda, akdariyya: V.akdariyya, malikiyya: V.malikiyya, mushtaraka: V.mushtaraka,
  father_residue: V.residue, grandfather_residue: V.residue, residue: V.residue,
  with_brother: V.doubleMale, with_grandfather: V.doubleMale,
};

/** Vers du Kawkab qui fondent une part (malikites) */
export function versesFor(reasons: Reason[]): Verse[] {
  const out: Verse[] = [];
  for (const r of reasons) for (const v of BY_REASON[r] ?? []) if (!out.includes(v)) out.push(v);
  return out;
}

/** Vers du Kawkab qui fondent une exclusion */
export function versesForExclusion(e: Exclusion): Verse[] {
  if (e.reason === "residue_empty") return V.emptyResidue;
  if (e.reason === "muadda") return V.muadda;
  if (e.reason === "malikiyya") return V.malikiyya;
  if (e.reason === "two_daughters") return V.blockedSonsDaughters;
  if (e.reason === "sister_residuary") return V.blockedPatBrother;
  switch (e.heir) {
    case "sonsSon": case "sonsDaughter": return e.by.includes("son") ? V.blockedSonsDaughters : V.blockedDescendants;
    case "grandfather": return V.blockedDescendants;
    case "paternalGrandmother": case "maternalGrandmother": return V.blockedGrandmothers;
    case "patBrother": case "patSister": return e.by.some((b) => b === "fullBrother" || b === "fullSister") ? V.blockedPatBrother : V.blockedSiblings;
    case "fullBrother": case "fullSister": case "uterineBrother": case "uterineSister": return V.blockedSiblings;
    case "fullUncle": case "patUncle": case "fullCousin": case "patCousin": return V.blockedUncles;
    default: return [];
  }
}

/** Vers du Kawkab sur le reliquat (Trésor public ou radd) */
export function versesForRemainder(r: Result): Verse[] {
  return r.radd || r.treasury.n > 0 ? V.treasury : [];
}
