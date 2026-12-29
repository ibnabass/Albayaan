/**
 * Calcul de la zakat selon les quatre écoles sunnites.
 * Biens monétaires (argent, or, argent métal, bijoux, marchandises, créances, actions) moins les dettes,
 * récoltes, bétail (chameaux, bovins, ovins et caprins) et zakat al-fitr.
 * Les prix de l'or et de l'argent sont saisis par l'utilisateur (ils changent chaque jour).
 * Outil pédagogique : il ne remplace pas l'avis d'un savant.
 */
import type { Madhhab as SunniSchool } from "../mawarith/engine";
/**
 * Les quatre écoles, plus « qaradawi » : les conclusions de Yūsuf al-Qaraḍāwī dans Fiqh al-Zakāt
 * (nisab de l'or, bijoux exemptés, dettes déduites, bêtes au pâturage seulement, zakat al-fitr en argent permise,
 * salaires et revenus professionnels zakatés à l'encaissement sans attendre l'année, revenus locatifs à 10 % du net).
 */
export type Madhhab = SunniSchool | "qaradawi";
export const ZAKAT_SCHOOLS: Madhhab[] = ["hanafi", "maliki", "shafii", "hanbali", "qaradawi"];

export const NISAB_GOLD_G = 85;        // 20 mithqāl d'or pur
export const NISAB_SILVER_G = 595;     // 200 dirhams d'argent pur
export const NISAB_CROPS_KG = 647;     // 5 awsuq = 300 ṣāʿ × 2,156 kg (Fiqh al-Zakāt, édition corrigée ; 653 kg dans les éditions antérieures)
export const SAA_KG = 2.156;           // un ṣāʿ de blé (Fiqh al-Zakāt, édition corrigée)
export const RATE = 0.025;

export type Karat = 24 | 22 | 21 | 18 | 14;
export const KARATS: Karat[] = [24, 22, 21, 18, 14];

export type WealthInput = {
  cash: number;               // espèces et comptes
  goldGrams: number; goldKarat: Karat;           // or épargné (lingots, pièces, bijoux non portés)
  jewelryGrams: number; jewelryKarat: Karat;     // bijoux en or portés de façon licite
  silverGrams: number;        // argent métal pur
  tradeGoods: number;         // valeur de revente des marchandises
  receivables: number;        // créances dont le remboursement est attendu
  shares: number;             // actions et placements (valeur de marché)
  debts: number;              // dettes échues à payer maintenant
  goldPrice: number;          // prix d'un gramme d'or 24 carats
  silverPrice: number;        // prix d'un gramme d'argent pur
  nisabBasis: "gold" | "silver";
  hawlComplete: boolean;      // une année lunaire s'est écoulée depuis que le nisab est atteint
};

/**
 * Nature de la récolte. Les écoles divergent sur ce qui est soumis :
 * - hanafites et al-Qaraḍāwī : tout ce que la terre produit ;
 * - malikites : les aliments de base que l'on conserve (céréales, légumineuses, dattes, raisins secs, olives, sésame…) ;
 *   l'arachide (gerte) par précaution selon Seydi El Hadji Malick Sy (Kifāyat al-Rāghibīn, chap. 10) ;
 * - chafiites : les aliments de base conservés seulement (pas les oléagineux, pas l'arachide) ;
 * - hanbalites : ce qui se mesure et se conserve (dont oléagineux et arachide).
 */
export type CropKind = "cereals" | "legumes" | "dates" | "oilseeds" | "groundnut" | "fruitsVeg";
export const CROP_KINDS: CropKind[] = ["cereals", "legumes", "groundnut", "dates", "oilseeds", "fruitsVeg"];
export type CropsInput = { kg: number; watering: "rain" | "irrigated" | "mixed"; pricePerKg: number; kind?: CropKind };

export function cropZakatable(m: Madhhab, kind: CropKind): boolean {
  if (m === "hanafi" || m === "qaradawi") return true;
  if (kind === "fruitsVeg") return false;
  if (m === "shafii") return kind === "cereals" || kind === "legumes" || kind === "dates";
  return true;   // malikites (arachide par précaution) et hanbalites
}
export type LivestockInput = { camels: number; cattle: number; sheep: number; fed: boolean };
export type FitrInput = { persons: number; pricePerKg: number };
/** Avis d'al-Qaraḍāwī seulement : revenus de l'année */
export type IncomeInput = {
  salary: number;        // salaires et revenus professionnels de l'année, après dépenses de base et dettes
  rentNet: number;       // revenus locatifs (immeubles, véhicules, machines) après charges, amortissement et dettes
  rentGross: number;     // revenus locatifs bruts, quand le net ne peut pas être calculé
};

export type Input = { madhhab: Madhhab; wealth: WealthInput; crops: CropsInput; livestock: LivestockInput; fitr: FitrInput; income: IncomeInput };

export type WealthResult = {
  gross: number; deducted: number; net: number;
  goldPure: number; jewelryCounted: boolean;
  nisabValue: number | null; reached: boolean; due: number;
  missingPrice: boolean;
  /** Chafiites : or et argent ne se complètent pas, chacun est jugé sur son propre nisab */
  separate?: { goldDue: number; silverDue: number; cashDue: number };
  notes: ("jewelry_hanafi" | "jewelry_exempt" | "debts_deducted" | "debts_not_deducted" | "hawl" | "combined" | "separate")[];
};
export type Animal = { kind: "sheep" | "bintMakhad" | "bintLabun" | "hiqqa" | "jadhaa" | "tabi" | "musinna"; count: number };
export type LivestockResult = { camels: Animal[]; cattle: Animal[]; sheep: Animal[]; exemptFed: boolean; any: boolean };
export type CropsResult = { reached: boolean; rate: number; dueKg: number; dueValue: number; nisabApplies: boolean; zakatable: boolean; kind: CropKind };
export type FitrResult = { kg: number; value: number; perPersonKg: number; moneyAllowed: boolean };
export type IncomeResult = { applies: boolean; salaryDue: number; rentDue: number; salaryReached: boolean; rentReached: boolean; due: number };
export type Result = { wealth: WealthResult; livestock: LivestockResult; crops: CropsResult; fitr: FitrResult; income: IncomeResult };

const round2 = (x: number) => Math.round(x * 100) / 100;
const pos = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);

export function calcWealth(m: Madhhab, w: WealthInput): WealthResult {
  const notes: WealthResult["notes"] = [];
  const goldPure = pos(w.goldGrams) * w.goldKarat / 24;
  const jewelryPure = pos(w.jewelryGrams) * w.jewelryKarat / 24;
  // Bijoux portés : soumis chez les hanafites, exemptés chez les trois autres écoles
  const jewelryCounted = m === "hanafi" && jewelryPure > 0;   // al-Qaraḍāwī suit ici la majorité
  if (jewelryPure > 0) notes.push(jewelryCounted ? "jewelry_hanafi" : "jewelry_exempt");
  const goldCounted = goldPure + (jewelryCounted ? jewelryPure : 0);
  const silver = pos(w.silverGrams);
  const needsGold = goldCounted > 0 || w.nisabBasis === "gold";
  const needsSilver = silver > 0 || w.nisabBasis === "silver";
  const missingPrice = (needsGold && !(w.goldPrice > 0)) || (needsSilver && !(w.silverPrice > 0));
  const goldValue = goldCounted * pos(w.goldPrice);
  const silverValue = silver * pos(w.silverPrice);
  const cashLike = pos(w.cash) + pos(w.tradeGoods) + pos(w.receivables) + pos(w.shares);
  const gross = goldValue + silverValue + cashLike;
  // Dettes : déduites chez hanafites, malikites, hanbalites ; non déduites chez les chafiites (nouvel avis d'al-Shāfiʿī)
  const deducted = m === "shafii" ? 0 : Math.min(pos(w.debts), gross);   // al-Qaraḍāwī : déduites
  if (pos(w.debts) > 0) notes.push(m === "shafii" ? "debts_not_deducted" : "debts_deducted");
  const net = gross - deducted;
  const nisabValue = missingPrice ? null : w.nisabBasis === "gold" ? NISAB_GOLD_G * w.goldPrice : NISAB_SILVER_G * w.silverPrice;
  if (!w.hawlComplete) notes.push("hawl");
  let reached = false, due = 0, separate: WealthResult["separate"];
  if (nisabValue !== null) {
    if (m === "shafii") {
      notes.push("separate");
      const goldDue = goldCounted >= NISAB_GOLD_G ? goldValue * RATE : 0;
      const silverDue = silver >= NISAB_SILVER_G ? silverValue * RATE : 0;
      const cashDue = cashLike >= nisabValue ? cashLike * RATE : 0;
      separate = { goldDue: round2(goldDue), silverDue: round2(silverDue), cashDue: round2(cashDue) };
      reached = goldDue + silverDue + cashDue > 0;
      due = goldDue + silverDue + cashDue;
    } else {
      if (goldValue > 0 && (silverValue > 0 || cashLike > 0)) notes.push("combined");
      reached = net >= nisabValue && net > 0;
      due = reached ? net * RATE : 0;
    }
  }
  if (!w.hawlComplete) due = 0;
  return { gross: round2(gross), deducted: round2(deducted), net: round2(net), goldPure: round2(goldCounted), jewelryCounted, nisabValue: nisabValue === null ? null : round2(nisabValue), reached, due: round2(due), missingPrice, separate, notes };
}

/** Meilleure combinaison a×A + b×B ≤ n couvrant le plus de têtes (à égalité, plus de grands animaux) */
function combo(n: number, A: number, B: number): [number, number] {
  let best: [number, number] = [0, 0], cover = -1;
  for (let b = 0; b * B <= n; b++) {
    const a = Math.floor((n - b * B) / A);
    const c = a * A + b * B;
    if (c > cover || (c === cover && b > best[1])) { cover = c; best = [a, b]; }
  }
  return best;
}

const push = (out: Animal[], kind: Animal["kind"], count: number) => { if (count > 0) out.push({ kind, count }); };

/** Chameaux (lettre d'Abū Bakr, hadith d'Anas, Bukhārī) */
export function camelsDue(n: number, m: Madhhab = "maliki"): Animal[] {
  const out: Animal[] = [];
  if (n < 5) return out;
  const small = (e: number) => {
    if (e < 5) return;
    if (e < 25) return push(out, "sheep", Math.floor(e / 5));
    if (e <= 35) return push(out, "bintMakhad", 1);
    if (e <= 45) return push(out, "bintLabun", 1);
    if (e <= 60) return push(out, "hiqqa", 1);
    if (e <= 75) return push(out, "jadhaa", 1);
    if (e <= 90) return push(out, "bintLabun", 2);
    return push(out, "hiqqa", 2);
  };
  if (n <= 120) { small(n); return out; }
  if (m === "hanafi") {
    // Au-delà de 120, les hanafites reprennent le barème (istiʾnāf) sur ce qui dépasse chaque cinquantaine
    const h = n < 150 ? 2 : Math.floor(n / 50);
    const e = n < 150 ? n - 120 : n - 50 * h;
    if (e >= 46) { push(out, "hiqqa", h + 1); return out; }
    push(out, "hiqqa", h);
    if (e >= 36) push(out, "bintLabun", 1);
    else if (e >= 25) push(out, "bintMakhad", 1);
    else if (e >= 5) push(out, "sheep", Math.floor(e / 5));
    return out;
  }
  const [a, b] = combo(n, 40, 50);
  push(out, "bintLabun", a); push(out, "hiqqa", b);
  return out;
}

/** Bovins (hadith de Muʿādh, Abū Dāwūd, Tirmidhī) */
export function cattleDue(n: number): Animal[] {
  const out: Animal[] = [];
  if (n < 30) return out;
  if (n < 40) return push(out, "tabi", 1), out;
  if (n < 60) return push(out, "musinna", 1), out;
  const [a, b] = combo(n, 30, 40);
  push(out, "tabi", a); push(out, "musinna", b);
  return out;
}

/** Ovins et caprins (lettre d'Abū Bakr) */
export function sheepDue(n: number): Animal[] {
  if (n < 40) return [];
  const c = n <= 120 ? 1 : n <= 200 ? 2 : n < 400 ? 3 : Math.floor(n / 100);
  return [{ kind: "sheep", count: c }];
}

export function calcLivestock(m: Madhhab, l: LivestockInput): LivestockResult {
  // Bêtes nourries à l'étable ou de travail : exemptées sauf chez les malikites
  const exemptFed = l.fed && m !== "maliki";
  const camels = exemptFed ? [] : camelsDue(Math.floor(pos(l.camels)), m);
  const cattle = exemptFed ? [] : cattleDue(Math.floor(pos(l.cattle)));
  const sheep = exemptFed ? [] : sheepDue(Math.floor(pos(l.sheep)));
  return { camels, cattle, sheep, exemptFed: exemptFed && pos(l.camels) + pos(l.cattle) + pos(l.sheep) > 0, any: camels.length + cattle.length + sheep.length > 0 };
}

export function calcCrops(m: Madhhab, c: CropsInput): CropsResult {
  const rate = c.watering === "rain" ? 0.1 : c.watering === "irrigated" ? 0.05 : 0.075;
  const nisabApplies = m !== "hanafi";            // Abū Ḥanīfa : pas de nisab pour les récoltes
  const kind = c.kind ?? "cereals";
  const zakatable = cropZakatable(m, kind);
  const kg = pos(c.kg);
  const reached = zakatable && kg > 0 && (!nisabApplies || kg >= NISAB_CROPS_KG);
  const dueKg = reached ? kg * rate : 0;
  return { reached, rate, dueKg: round2(dueKg), dueValue: round2(dueKg * pos(c.pricePerKg)), nisabApplies, zakatable, kind };
}

export function calcFitr(m: Madhhab, f: FitrInput): FitrResult {
  const kg = Math.floor(pos(f.persons)) * SAA_KG;
  // Valeur en argent : hanafites, et al-Qaraḍāwī (plus utile au pauvre aujourd'hui)
  return { kg: round2(kg), value: round2(kg * pos(f.pricePerKg)), perPersonKg: SAA_KG, moneyAllowed: m === "hanafi" || m === "qaradawi" };
}

/**
 * Al-Qaraḍāwī, Fiqh al-Zakāt : le bien acquis (salaires, honoraires, revenus d'exploitation) est zakaté à l'encaissement,
 * sans attendre l'année, sur le net (après dettes et minimum vital), s'il atteint le nisab de la monnaie (85 g d'or) :
 * 2,5 % pour les salaires ; 10 % du net (ou 5 % du brut) pour les revenus d'immeubles, véhicules, machines louées.
 */
export function calcIncome(m: Madhhab, i: IncomeInput, goldPrice: number): IncomeResult {
  const applies = m === "qaradawi";
  const nisab = NISAB_GOLD_G * pos(goldPrice);
  if (!applies || nisab <= 0) return { applies, salaryDue: 0, rentDue: 0, salaryReached: false, rentReached: false, due: 0 };
  const salary = pos(i.salary);
  const rentNet = pos(i.rentNet), rentGross = pos(i.rentGross);
  const salaryReached = salary >= nisab;
  const rentBase = rentNet > 0 ? rentNet : rentGross;
  const rentReached = rentBase >= nisab;
  const salaryDue = salaryReached ? salary * RATE : 0;
  const rentDue = rentReached ? (rentNet > 0 ? rentNet * 0.1 : rentGross * 0.05) : 0;
  return { applies, salaryDue: round2(salaryDue), rentDue: round2(rentDue), salaryReached, rentReached, due: round2(salaryDue + rentDue) };
}

export function calculate(input: Input): Result {
  return {
    wealth: calcWealth(input.madhhab, input.wealth),
    livestock: calcLivestock(input.madhhab, input.livestock),
    crops: calcCrops(input.madhhab, input.crops),
    fitr: calcFitr(input.madhhab, input.fitr),
    income: calcIncome(input.madhhab, input.income, input.wealth.goldPrice),
  };
}

export const emptyInput = (madhhab: Madhhab = "maliki"): Input => ({
  madhhab,
  wealth: { cash: 0, goldGrams: 0, goldKarat: 18, jewelryGrams: 0, jewelryKarat: 18, silverGrams: 0, tradeGoods: 0, receivables: 0, shares: 0, debts: 0, goldPrice: 0, silverPrice: 0, nisabBasis: "gold", hawlComplete: true },
  crops: { kg: 0, watering: "rain", pricePerKg: 0, kind: "cereals" },
  livestock: { camels: 0, cattle: 0, sheep: 0, fed: false },
  fitr: { persons: 0, pricePerKg: 0 },
  income: { salary: 0, rentNet: 0, rentGross: 0 },
});
