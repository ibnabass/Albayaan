/**
 * Calcul des parts d'héritage selon les quatre écoles sunnites (hanafite, malikite, chafiite, hanbalite).
 *
 * Étapes : exclusions (ḥajb) → parts fixes (furūḍ) → héritiers résiduaires (ʿaṣaba)
 * → dépassement (ʿawl) ou reliquat (radd / Trésor public) → cas particuliers
 * (ʿUmariyyatān, mushtaraka, akdariyya, grand-père avec frères et sœurs).
 *
 * Périmètre : héritiers par parts fixes et ʿaṣaba par la parenté jusqu'aux cousins germains paternels.
 * Non traités : proches éloignés (dhawū al-arḥām), arrière-petits-enfants et générations plus lointaines,
 * enfant à naître, disparu, décès simultanés, testament obligatoire (waṣiyya wājiba).
 * Outil pédagogique : il ne remplace ni un savant ni un notaire.
 */
import { add, cmp, div, F, isZero, lcm, max, mul, ONE, sub, sum, ZERO, type Frac } from "./fraction";

export type Madhhab = "hanafi" | "maliki" | "shafii" | "hanbali";
export const MADHHABS: Madhhab[] = ["hanafi", "maliki", "shafii", "hanbali"];

export type HeirKey =
  | "husband" | "wife"
  | "son" | "daughter" | "sonsSon" | "sonsDaughter"
  | "father" | "mother" | "grandfather" | "paternalGrandmother" | "maternalGrandmother"
  | "fullBrother" | "fullSister" | "patBrother" | "patSister" | "uterineBrother" | "uterineSister"
  | "fullNephew" | "patNephew" | "fullUncle" | "patUncle" | "fullCousin" | "patCousin";

/** Héritiers proposés, dans l'ordre d'affichage, avec le nombre maximal possible */
export const HEIR_DEFS: { key: HeirKey; group: "spouse" | "descendants" | "ascendants" | "siblings" | "distant"; max: number; male: boolean }[] = [
  { key: "husband", group: "spouse", max: 1, male: true },
  { key: "wife", group: "spouse", max: 4, male: false },
  { key: "son", group: "descendants", max: 30, male: true },
  { key: "daughter", group: "descendants", max: 30, male: false },
  { key: "sonsSon", group: "descendants", max: 30, male: true },
  { key: "sonsDaughter", group: "descendants", max: 30, male: false },
  { key: "father", group: "ascendants", max: 1, male: true },
  { key: "mother", group: "ascendants", max: 1, male: false },
  { key: "grandfather", group: "ascendants", max: 1, male: true },
  { key: "paternalGrandmother", group: "ascendants", max: 1, male: false },
  { key: "maternalGrandmother", group: "ascendants", max: 1, male: false },
  { key: "fullBrother", group: "siblings", max: 30, male: true },
  { key: "fullSister", group: "siblings", max: 30, male: false },
  { key: "patBrother", group: "siblings", max: 30, male: true },
  { key: "patSister", group: "siblings", max: 30, male: false },
  { key: "uterineBrother", group: "siblings", max: 30, male: true },
  { key: "uterineSister", group: "siblings", max: 30, male: false },
  { key: "fullNephew", group: "distant", max: 30, male: true },
  { key: "patNephew", group: "distant", max: 30, male: true },
  { key: "fullUncle", group: "distant", max: 30, male: true },
  { key: "patUncle", group: "distant", max: 30, male: true },
  { key: "fullCousin", group: "distant", max: 30, male: true },
  { key: "patCousin", group: "distant", max: 30, male: true },
];

export type Input = {
  deceased: "male" | "female";
  heirs: Partial<Record<HeirKey, number>>;
  madhhab: Madhhab;
  /** Chafiites : appliquer le radd (avis des savants tardifs) au lieu de verser le reliquat au Trésor public */
  lateRadd?: boolean;
  /**
   * Malikites : un Trésor public régulier, tenu par un imam juste, existe. Par défaut non : suivant al-Ṭurṭūshī,
   * comme le retient Seydi El Hadji Malick Sy dans al-Kawkab al-Munīr, le reliquat revient alors aux héritiers à part fixe.
   */
  justTreasury?: boolean;
};

/** Raison de la part, traduite et expliquée par l'interface (avec sa preuve) */
export type Reason =
  | "husband_half" | "husband_quarter" | "wife_quarter" | "wife_eighth"
  | "mother_third" | "mother_sixth" | "mother_umariyya"
  | "father_sixth" | "father_sixth_residue" | "father_residue"
  | "grandfather_sixth" | "grandfather_sixth_residue" | "grandfather_residue"
  | "grandfather_muqasama" | "grandfather_third" | "grandfather_third_rest" | "grandfather_min_sixth"
  | "grandmother_sixth"
  | "daughter_half" | "daughters_two_thirds" | "with_brother"
  | "sonsDaughter_half" | "sonsDaughters_two_thirds" | "sonsDaughter_sixth"
  | "sister_half" | "sisters_two_thirds" | "patSister_sixth" | "sisters_with_daughters"
  | "uterine_sixth" | "uterine_third"
  | "residue" | "with_grandfather" | "muadda"
  | "mushtaraka" | "akdariyya" | "malikiyya";

export type Exclusion = { heir: HeirKey; count: number; by: HeirKey[]; reason: "blocked" | "two_daughters" | "two_full_sisters" | "sister_residuary" | "residue_empty" | "muadda" | "malikiyya" };

export type ShareLine = {
  heir: HeirKey;
  count: number;
  /** Part de tout le groupe (ex. les 3 filles ensemble) */
  share: Frac;
  perHead: Frac;
  reasons: Reason[];
  /** Part fixe avant ʿawl ou radd, quand il y en a une */
  fixed?: Frac;
};

export type Result = {
  madhhab: Madhhab;
  lines: ShareLine[];
  excluded: Exclusion[];
  awl: boolean;
  radd: boolean;
  /** Reliquat non attribué (Trésor public, ou proches éloignés) */
  treasury: Frac;
  treasuryReason?: "bayt_al_mal" | "distant_kin";
  special: ("umariyya" | "mushtaraka" | "akdariyya" | "malikiyya" | "grandfather_siblings" | "hanbali_grandmother" | "hanafi_grandfather")[];
  /** Base du problème (aṣl al-masʾala) après ʿawl, et base corrigée pour des parts entières par personne (taṣḥīḥ) */
  base: number;
  baseOriginal: number;
  baseCorrected: number;
  errors: string[];
};

const RESIDUARY_ORDER: HeirKey[] = ["fullNephew", "patNephew", "fullUncle", "patUncle", "fullCousin", "patCousin"];

export function validate(input: Input): string[] {
  const e: string[] = [];
  const h = input.heirs;
  for (const d of HEIR_DEFS) {
    const c = h[d.key] ?? 0;
    if (!Number.isInteger(c) || c < 0 || c > d.max) e.push(`count:${d.key}`);
  }
  if (input.deceased === "male" && (h.husband ?? 0) > 0) e.push("husband_of_male");
  if (input.deceased === "female" && (h.wife ?? 0) > 0) e.push("wife_of_female");
  return e;
}

export function calculate(input: Input): Result {
  const m = input.madhhab;
  const zayd = m !== "hanafi";                       // grand-père et frères : méthode de Zayd ibn Thābit
  const raw = input.heirs;
  const c = (k: HeirKey) => raw[k] ?? 0;
  const errors = validate(input);
  const result: Result = { madhhab: m, lines: [], excluded: [], awl: false, radd: false, treasury: ZERO, special: [], base: 1, baseOriginal: 1, baseCorrected: 1, errors };
  if (errors.length) return result;

  const n: Record<HeirKey, number> = Object.fromEntries(HEIR_DEFS.map((d) => [d.key, c(d.key)])) as Record<HeirKey, number>;
  const excl = new Map<HeirKey, Exclusion>();
  const exclude = (heir: HeirKey, by: HeirKey[], reason: Exclusion["reason"] = "blocked") => {
    if (n[heir] > 0 && !excl.has(heir)) excl.set(heir, { heir, count: n[heir], by: by.filter((b) => n[b] > 0), reason });
  };
  const alive = (k: HeirKey) => n[k] > 0 && !excl.has(k);

  const maleDesc = n.son > 0 || n.sonsSon > 0;
  const femaleDesc = n.daughter > 0 || n.sonsDaughter > 0;
  const anyDesc = maleDesc || femaleDesc;

  // ── 1. Exclusions (ḥajb) ──────────────────────────────────────────
  if (n.son) { exclude("sonsSon", ["son"]); exclude("sonsDaughter", ["son"]); }
  if (n.daughter >= 2 && !n.sonsSon) exclude("sonsDaughter", ["daughter"], "two_daughters");
  if (n.father) exclude("grandfather", ["father"]);
  if (n.mother) { exclude("paternalGrandmother", ["mother"]); exclude("maternalGrandmother", ["mother"]); }
  // Le père exclut sa propre mère, sauf chez les hanbalites (« la grand-mère hérite avec son fils »)
  if (n.father && m !== "hanbali") exclude("paternalGrandmother", ["father"]);

  const siblingBlockers: HeirKey[] = ["son", "sonsSon", "father"];
  const blockedSiblings = n.son > 0 || n.sonsSon > 0 || n.father > 0;
  const hanafiGrandfather = !zayd && alive("grandfather");
  for (const k of ["fullBrother", "fullSister", "patBrother", "patSister"] as HeirKey[]) {
    if (blockedSiblings) exclude(k, siblingBlockers);
    else if (hanafiGrandfather) exclude(k, ["grandfather"]);
  }
  // Sœur germaine résiduaire avec les filles (ʿaṣaba maʿa al-ghayr) : elle compte comme un frère germain
  const fullSisterWithDaughters = alive("fullSister") && femaleDesc && !alive("fullBrother") && !alive("grandfather");
  // Avec le grand-père (écoles de Zayd), les consanguins sont d'abord comptés contre lui (muʿādda), puis exclus plus bas
  if (alive("fullBrother") && !(zayd && alive("grandfather"))) { exclude("patBrother", ["fullBrother"]); exclude("patSister", ["fullBrother"]); }
  if (fullSisterWithDaughters) { exclude("patBrother", ["fullSister"], "sister_residuary"); exclude("patSister", ["fullSister"], "sister_residuary"); }
  if (n.fullSister >= 2 && !n.patBrother && !alive("grandfather")) exclude("patSister", ["fullSister"], "two_full_sisters");
  if (anyDesc || n.father || alive("grandfather")) {
    for (const k of ["uterineBrother", "uterineSister"] as HeirKey[]) exclude(k, ["son", "daughter", "sonsSon", "sonsDaughter", "father", "grandfather"]);
  }
  // Neveux, oncles, cousins : exclus par tout résiduaire plus proche
  const higher: HeirKey[] = ["son", "sonsSon", "father", "grandfather", "fullBrother", "patBrother"];
  const higherPresent = higher.filter((k) => alive(k));
  const sisterResiduary = fullSisterWithDaughters || (alive("patSister") && femaleDesc && !alive("patBrother"));
  RESIDUARY_ORDER.forEach((k, i) => {
    const nearer = [...higherPresent, ...RESIDUARY_ORDER.slice(0, i).filter((x) => alive(x))];
    if (nearer.length) exclude(k, nearer);
    else if (sisterResiduary) exclude(k, [fullSisterWithDaughters ? "fullSister" : "patSister"], "sister_residuary");
  });

  // ── 2. Akdariyya (époux, mère, grand-père, une sœur) — écoles de Zayd ──
  const present = HEIR_DEFS.filter((d) => n[d.key] > 0).map((d) => d.key);
  const only = (keys: HeirKey[]) => present.every((k) => keys.includes(k));
  if (zayd && n.husband && n.mother && n.grandfather && (n.fullSister + n.patSister === 1) && only(["husband", "mother", "grandfather", "fullSister", "patSister"])) {
    const sister: HeirKey = n.fullSister ? "fullSister" : "patSister";
    result.special.push("akdariyya");
    result.awl = true;
    result.lines = [
      line("husband", 1, F(9, 27), ["husband_half", "akdariyya"], F(1, 2)),
      line("mother", 1, F(6, 27), ["mother_third", "akdariyya"], F(1, 3)),
      line("grandfather", 1, F(8, 27), ["akdariyya"], F(1, 6)),
      line(sister, 1, F(4, 27), ["akdariyya"], F(1, 2)),
    ];
    return finish(result, excl, 6);
  }

  // ── 3. Parts fixes (furūḍ) ─────────────────────────────────────────
  const fixed = new Map<HeirKey, { share: Frac; reasons: Reason[] }>();
  const setFixed = (k: HeirKey, share: Frac, reason: Reason) => { if (alive(k)) fixed.set(k, { share, reasons: [reason] }); };

  if (alive("husband")) setFixed("husband", anyDesc ? F(1, 4) : F(1, 2), anyDesc ? "husband_quarter" : "husband_half");
  if (alive("wife")) setFixed("wife", anyDesc ? F(1, 8) : F(1, 4), anyDesc ? "wife_eighth" : "wife_quarter");

  // Frères et sœurs de toute sorte, même exclus, ramènent la mère au sixième dès qu'ils sont deux
  const siblingsCount = n.fullBrother + n.fullSister + n.patBrother + n.patSister + n.uterineBrother + n.uterineSister;
  const spouse: HeirKey | null = alive("husband") ? "husband" : alive("wife") ? "wife" : null;
  const umariyya = !!spouse && alive("father") && alive("mother") && !anyDesc && siblingsCount < 2
    && HEIR_DEFS.filter((d) => alive(d.key)).every((d) => [spouse, "father", "mother"].includes(d.key));
  if (alive("mother")) {
    if (umariyya) {
      const rest = sub(ONE, fixed.get(spouse!)!.share);
      fixed.set("mother", { share: mul(rest, F(1, 3)), reasons: ["mother_umariyya"] });
      result.special.push("umariyya");
    } else setFixed("mother", anyDesc || siblingsCount >= 2 ? F(1, 6) : F(1, 3), anyDesc || siblingsCount >= 2 ? "mother_sixth" : "mother_third");
  }
  if (alive("father") && anyDesc) setFixed("father", F(1, 6), maleDesc ? "father_sixth" : "father_sixth_residue");
  const gfWithSiblings = zayd && alive("grandfather") && ["fullBrother", "fullSister", "patBrother", "patSister"].some((k) => alive(k as HeirKey));
  if (alive("grandfather") && anyDesc && !gfWithSiblings) setFixed("grandfather", F(1, 6), maleDesc ? "grandfather_sixth" : "grandfather_sixth_residue");

  const grandmothers = (["paternalGrandmother", "maternalGrandmother"] as HeirKey[]).filter(alive);
  grandmothers.forEach((g) => fixed.set(g, { share: F(1, 6 * grandmothers.length), reasons: ["grandmother_sixth"] }));
  if (n.father && alive("paternalGrandmother")) result.special.push("hanbali_grandmother");

  if (alive("daughter") && !n.son) setFixed("daughter", n.daughter === 1 ? F(1, 2) : F(2, 3), n.daughter === 1 ? "daughter_half" : "daughters_two_thirds");
  if (alive("sonsDaughter") && !n.sonsSon) {
    if (n.daughter === 1) setFixed("sonsDaughter", F(1, 6), "sonsDaughter_sixth");
    else if (n.daughter === 0) setFixed("sonsDaughter", n.sonsDaughter === 1 ? F(1, 2) : F(2, 3), n.sonsDaughter === 1 ? "sonsDaughter_half" : "sonsDaughters_two_thirds");
  }
  if (!gfWithSiblings) {
    if (alive("fullSister") && !alive("fullBrother") && !femaleDesc) setFixed("fullSister", n.fullSister === 1 ? F(1, 2) : F(2, 3), n.fullSister === 1 ? "sister_half" : "sisters_two_thirds");
    if (alive("patSister") && !alive("patBrother") && !femaleDesc) {
      if (n.fullSister === 1) setFixed("patSister", F(1, 6), "patSister_sixth");
      else if (n.fullSister === 0) setFixed("patSister", n.patSister === 1 ? F(1, 2) : F(2, 3), n.patSister === 1 ? "sister_half" : "sisters_two_thirds");
    }
  }
  const uterine = (["uterineBrother", "uterineSister"] as HeirKey[]).filter(alive);
  const uterineHeads = uterine.reduce((s, k) => s + n[k], 0);
  if (uterineHeads === 1) setFixed(uterine[0], F(1, 6), "uterine_sixth");
  if (uterineHeads >= 2) uterine.forEach((k) => fixed.set(k, { share: F(n[k], 3 * uterineHeads), reasons: ["uterine_third"] }));   // à parts égales, homme = femme

  // ── 4. Grand-père avec frères et sœurs (écoles de Zayd) ─────────────
  let gfShares: Map<HeirKey, { share: Frac; reasons: Reason[] }> | null = null;
  // Mālikiyya (avis propre à l'imam Mālik) : époux, mère ou grand-mère, grand-père, au moins deux utérins et des consanguins.
  // Le grand-père écarte les utérins et prend le tiers qui leur serait revenu ; les consanguins, qui n'auraient rien eu face aux utérins, n'ont rien.
  const malikiyya = m === "maliki" && gfWithSiblings && !anyDesc && alive("husband") && (alive("mother") || grandmothers.length > 0)
    && n.uterineBrother + n.uterineSister >= 2 && alive("patBrother") && !alive("fullBrother") && !alive("fullSister");
  if (malikiyya) {
    result.special.push("malikiyya");
    gfShares = new Map([["grandfather", { share: sub(ONE, sum([...fixed.values()].map((f) => f.share))), reasons: ["malikiyya"] }]]);
    exclude("patBrother", ["grandfather"], "malikiyya");
    exclude("patSister", ["grandfather"], "malikiyya");
  } else if (gfWithSiblings) {
    result.special.push("grandfather_siblings");
    gfShares = grandfatherWithSiblings(n, alive, sum([...fixed.values()].map((f) => f.share)), femaleDesc, exclude);
  }
  if (hanafiGrandfather && ["fullBrother", "fullSister", "patBrother", "patSister"].some((k) => n[k as HeirKey] > 0) && !blockedSiblings) result.special.push("hanafi_grandfather");

  // ── 5. ʿAwl, résiduaires, radd ──────────────────────────────────────
  let fixedTotal = sum([...fixed.values()].map((f) => f.share));
  if (gfShares) fixedTotal = add(fixedTotal, sum([...gfShares.values()].map((f) => f.share)));
  const baseOriginal = [...fixed.values(), ...(gfShares?.values() ?? [])].reduce((b, f) => lcm(b, f.share.d), 1);
  const final = new Map<HeirKey, { share: Frac; reasons: Reason[]; fixed?: Frac }>();
  for (const [k, f] of fixed) final.set(k, { ...f, fixed: f.share });
  if (gfShares) for (const [k, f] of gfShares) final.set(k, { ...f });

  if (cmp(fixedTotal, ONE) > 0) {
    // Les parts dépassent la succession : réduction proportionnelle (ʿawl)
    result.awl = true;
    for (const f of final.values()) f.share = div(f.share, fixedTotal);
    excludeResiduaries(n, alive, exclude, final);
  } else {
    let rest = sub(ONE, fixedTotal);
    const group = gfShares ? null : residuaryGroup(n, alive, femaleDesc);
    if (group && !isZero(rest)) {
      distribute(group, rest, n, final);
    } else if (group && isZero(rest)) {
      // Résiduaires sans reste : mushtaraka (ḥimāriyya) pour les frères germains chez malikites et chafiites
      const mushtaraka = group.heirs.includes("fullBrother") && uterineHeads >= 2 && alive("husband")
        && (alive("mother") || grandmothers.length > 0);
      if (mushtaraka && (m === "maliki" || m === "shafii")) {
        result.special.push("mushtaraka");
        const heads = uterineHeads + n.fullBrother + n.fullSister;
        const third = F(1, 3);
        for (const k of [...uterine, "fullBrother", "fullSister"] as HeirKey[]) {
          if (!alive(k)) continue;
          final.set(k, { share: F(third.n * n[k], third.d * heads), reasons: ["mushtaraka"], fixed: fixed.get(k)?.share });
        }
      } else {
        if (mushtaraka) result.special.push("mushtaraka");
        for (const k of group.heirs) if (!final.has(k)) exclude(k, [], "residue_empty");
      }
    } else if (!isZero(rest) && !gfShares) {
      // Reliquat sans résiduaire : radd, ou Trésor public
      const takers = [...final.entries()].filter(([k]) => k !== "husband" && k !== "wife");
      const raddAllowed = m === "hanafi" || m === "hanbali" || (m === "maliki" && !input.justTreasury) || (m === "shafii" && input.lateRadd);
      if (takers.length && raddAllowed) {
        result.radd = true;
        const spouseShare = spouse && final.has(spouse) ? final.get(spouse)!.share : ZERO;
        const pool = sub(ONE, spouseShare);
        const takerTotal = sum(takers.map(([, f]) => f.share));
        for (const [, f] of takers) f.share = mul(pool, div(f.share, takerTotal));
        rest = ZERO;
      } else {
        result.treasury = rest;
        result.treasuryReason = takers.length ? "bayt_al_mal" : "distant_kin";
      }
    }
  }

  result.lines = HEIR_DEFS.filter((d) => final.has(d.key)).map((d) => {
    const f = final.get(d.key)!;
    return line(d.key, n[d.key], f.share, f.reasons, f.fixed);
  });
  return finish(result, excl, baseOriginal);
}

// ── Outils internes ────────────────────────────────────────────────

function line(heir: HeirKey, count: number, share: Frac, reasons: Reason[], fixed?: Frac): ShareLine {
  return { heir, count, share, perHead: div(share, F(count)), reasons, fixed };
}

function finish(r: Result, excl: Map<HeirKey, Exclusion>, baseOriginal: number): Result {
  const order = HEIR_DEFS.map((d) => d.key);
  r.excluded = [...excl.values()].filter((e) => !r.lines.some((l) => l.heir === e.heir)).sort((a, b) => order.indexOf(a.heir) - order.indexOf(b.heir));
  r.baseOriginal = baseOriginal;
  // Base après ʿawl (ex. 6 → 8), ou base commune de toutes les parts
  r.base = r.lines.reduce((b, l) => lcm(b, l.share.d), r.treasury.d);
  if (!r.awl) r.base = lcm(r.base, baseOriginal);
  r.baseCorrected = r.lines.reduce((b, l) => lcm(b, l.perHead.d), r.base);
  return r;
}

type Group = { heirs: HeirKey[]; reasons: Reason[] };

/** Premier groupe de résiduaires présent, par ordre de priorité */
function residuaryGroup(n: Record<HeirKey, number>, alive: (k: HeirKey) => boolean, femaleDesc: boolean): Group | null {
  if (alive("son")) return { heirs: ["son", "daughter"].filter((k) => n[k as HeirKey] > 0) as HeirKey[], reasons: ["residue"] };
  if (alive("sonsSon")) return { heirs: ["sonsSon", "sonsDaughter"].filter((k) => alive(k as HeirKey)) as HeirKey[], reasons: ["residue"] };
  if (alive("father")) return { heirs: ["father"], reasons: ["residue"] };
  if (alive("grandfather")) return { heirs: ["grandfather"], reasons: ["residue"] };
  if (alive("fullBrother")) return { heirs: ["fullBrother", "fullSister"].filter((k) => alive(k as HeirKey)) as HeirKey[], reasons: ["residue"] };
  if (alive("fullSister") && femaleDesc) return { heirs: ["fullSister"], reasons: ["sisters_with_daughters"] };
  if (alive("patBrother")) return { heirs: ["patBrother", "patSister"].filter((k) => alive(k as HeirKey)) as HeirKey[], reasons: ["residue"] };
  if (alive("patSister") && femaleDesc) return { heirs: ["patSister"], reasons: ["sisters_with_daughters"] };
  for (const k of RESIDUARY_ORDER) if (alive(k)) return { heirs: [k], reasons: ["residue"] };
  return null;
}

/** Partage du reste entre résiduaires : à l'homme la part de deux femmes */
function distribute(group: Group, rest: Frac, n: Record<HeirKey, number>, final: Map<HeirKey, { share: Frac; reasons: Reason[]; fixed?: Frac }>) {
  const males = new Set<HeirKey>(["son", "sonsSon", "father", "grandfather", "fullBrother", "patBrother", ...RESIDUARY_ORDER]);
  const units = group.heirs.reduce((s, k) => s + n[k] * (males.has(k) ? 2 : 1), 0);
  const mixed = group.heirs.some((k) => males.has(k)) && group.heirs.some((k) => !males.has(k));
  for (const k of group.heirs) {
    const part = F(rest.n * n[k] * (males.has(k) ? 2 : 1), rest.d * units);
    const prev = final.get(k);
    const reasons: Reason[] = mixed ? ["with_brother"] : k === "father" ? ["father_residue"] : k === "grandfather" ? ["grandfather_residue"] : group.reasons;
    if (prev) {
      // Le père ou le grand-père avec des filles : sixième + reste ; une fille n'a plus de part fixe à côté d'un fils
      final.set(k, { share: add(prev.share, part), reasons: [...prev.reasons], fixed: prev.fixed });
    } else final.set(k, { share: part, reasons });
  }
}

/** En cas de ʿawl, les résiduaires sans part fixe n'ont plus rien */
function excludeResiduaries(n: Record<HeirKey, number>, alive: (k: HeirKey) => boolean, exclude: (h: HeirKey, by: HeirKey[], r?: Exclusion["reason"]) => void, final: Map<HeirKey, unknown>) {
  for (const d of HEIR_DEFS) if (alive(d.key) && !final.has(d.key)) exclude(d.key, [], "residue_empty");
}

/**
 * Grand-père avec frères et sœurs germains ou consanguins (méthode de Zayd ibn Thābit : malikites, chafiites, hanbalites).
 * Le grand-père prend la meilleure de ces options : partage comme un frère (muqāsama), le tiers de la succession
 * (s'il n'y a pas d'autres héritiers à part fixe), ou le sixième de la succession / le tiers du reste (s'il y en a).
 * Les consanguins sont comptés contre le grand-père avec les germains, puis leur part revient aux germains (muʿādda).
 */
function grandfatherWithSiblings(
  n: Record<HeirKey, number>, alive: (k: HeirKey) => boolean, othersFixed: Frac, _femaleDesc: boolean,
  exclude: (h: HeirKey, by: HeirKey[], r?: Exclusion["reason"]) => void,
) {
  const out = new Map<HeirKey, { share: Frac; reasons: Reason[] }>();
  const rest = sub(ONE, othersFixed);
  const sib = { fb: alive("fullBrother") ? n.fullBrother : 0, fs: alive("fullSister") ? n.fullSister : 0, pb: alive("patBrother") ? n.patBrother : 0, ps: alive("patSister") ? n.patSister : 0 };
  const units = 2 + 2 * (sib.fb + sib.pb) + sib.fs + sib.ps;
  const muqasama = cmp(rest, ZERO) > 0 ? mul(rest, F(2, units)) : ZERO;
  let gf: Frac; let reason: Reason;
  if (isZero(othersFixed)) {
    gf = max(F(1, 3), muqasama);
    reason = cmp(muqasama, F(1, 3)) >= 0 ? "grandfather_muqasama" : "grandfather_third";
  } else {
    const opts: [Frac, Reason][] = [[F(1, 6), "grandfather_min_sixth"], [mul(rest, F(1, 3)), "grandfather_third_rest"], [muqasama, "grandfather_muqasama"]];
    [gf, reason] = opts.reduce((best, o) => (cmp(o[0], best[0]) > 0 ? o : best));
  }
  out.set("grandfather", { share: gf, reasons: [reason] });
  let pool = sub(rest, gf);
  if (cmp(pool, ZERO) <= 0) {
    for (const k of ["fullBrother", "fullSister", "patBrother", "patSister"] as HeirKey[]) if (alive(k)) exclude(k, ["grandfather"], "residue_empty");
    return out;
  }
  const split = (keys: HeirKey[], amount: Frac, r: Reason) => {
    const u = keys.reduce((s, k) => s + n[k] * (k.endsWith("Brother") ? 2 : 1), 0);
    for (const k of keys) out.set(k, { share: F(amount.n * n[k] * (k.endsWith("Brother") ? 2 : 1), amount.d * u), reasons: [r] });
  };
  const fullKeys = (["fullBrother", "fullSister"] as HeirKey[]).filter((k) => alive(k));
  const patKeys = (["patBrother", "patSister"] as HeirKey[]).filter((k) => alive(k));
  if (sib.fb > 0 || (fullKeys.length && !patKeys.length)) {
    split(fullKeys, pool, "with_grandfather");
    for (const k of patKeys) exclude(k, ["fullBrother", "fullSister"].filter((x) => alive(x as HeirKey)) as HeirKey[], "muadda");
  } else if (fullKeys.length) {
    // Sœurs germaines seules face aux consanguins : elles reprennent jusqu'à leur part (½ ou ⅔), le reste aux consanguins
    const cap = sib.fs === 1 ? F(1, 2) : F(2, 3);
    const take = cmp(pool, cap) > 0 ? cap : pool;
    split(["fullSister"], take, "muadda");
    pool = sub(pool, take);
    if (cmp(pool, ZERO) > 0) split(patKeys, pool, "with_grandfather");
    else for (const k of patKeys) exclude(k, ["fullSister"], "muadda");
  } else {
    split(patKeys, pool, "with_grandfather");
  }
  return out;
}

/** Montants par personne pour une succession nette donnée (arrondis au centime) */
export function amounts(r: Result, net: number) {
  return r.lines.map((l) => ({ heir: l.heir, total: round2(net * l.share.n / l.share.d), each: round2(net * l.perHead.n / l.perHead.d) }));
}
const round2 = (x: number) => Math.round(x * 100) / 100;

/** Succession nette : biens − frais funéraires − dettes − legs (limité au tiers du reste) */
export function netEstate(estate: number, funeral: number, debts: number, bequest: number) {
  const afterDebts = Math.max(0, estate - funeral - debts);
  const bequestCapped = Math.min(Math.max(0, bequest), afterDebts / 3);
  return { afterDebts: round2(afterDebts), bequest: round2(bequestCapped), net: round2(afterDebts - bequestCapped), capped: bequest > afterDebts / 3 };
}
