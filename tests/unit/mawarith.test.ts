import { describe, expect, it } from "vitest";
import { calculate, MADHHABS, netEstate, type HeirKey, type Input, type Madhhab } from "@/lib/mawarith/engine";
import { str } from "@/lib/mawarith/fraction";

/** Parts finales sous forme { héritier: "n/d" } (part du groupe) */
function shares(heirs: Input["heirs"], madhhab: Madhhab = "maliki", deceased: Input["deceased"] = "male", option = false) {
  const r = calculate({ deceased, heirs, madhhab, lateRadd: option, justTreasury: option });
  expect(r.errors).toEqual([]);
  return { map: Object.fromEntries(r.lines.map((l) => [l.heir, str(l.share)])) as Partial<Record<HeirKey, string>>, r };
}
const all = (fn: (m: Madhhab) => void) => MADHHABS.forEach(fn);

describe("cas d'école communs aux quatre écoles", () => {
  it("fils et fille : à l'homme la part de deux femmes", () => all((m) => {
    expect(shares({ son: 1, daughter: 1 }, m).map).toEqual({ son: "2/3", daughter: "1/3" });
  }));
  it("époux et fils : un quart, puis le reste", () => all((m) => {
    expect(shares({ husband: 1, son: 2 }, m, "female").map).toEqual({ husband: "1/4", son: "3/4" });
  }));
  it("ʿUmariyya avec l'époux : la mère prend le tiers du reste", () => all((m) => {
    const { map, r } = shares({ husband: 1, father: 1, mother: 1 }, m, "female");
    expect(map).toEqual({ husband: "1/2", father: "1/3", mother: "1/6" });
    expect(r.special).toContain("umariyya");
  }));
  it("ʿUmariyya avec l'épouse", () => all((m) => {
    expect(shares({ wife: 1, father: 1, mother: 1 }, m).map).toEqual({ wife: "1/4", father: "1/2", mother: "1/4" });
  }));
  it("ʿawl : époux, deux sœurs germaines, mère (6 → 8)", () => all((m) => {
    const { map, r } = shares({ husband: 1, fullSister: 2, mother: 1 }, m, "female");
    expect(map).toEqual({ husband: "3/8", mother: "1/8", fullSister: "1/2" });
    expect(r.awl).toBe(true);
    expect(r.baseOriginal).toBe(6);
    expect(r.base).toBe(8);
  }));
  it("Minbariyya : épouse, deux filles, père, mère (24 → 27)", () => all((m) => {
    const { map, r } = shares({ wife: 1, daughter: 2, father: 1, mother: 1 }, m);
    expect(map).toEqual({ wife: "1/9", daughter: "16/27", father: "4/27", mother: "4/27" });
    expect(r.base).toBe(27);
  }));
  it("fille, petite-fille (fille du fils), sœur germaine : ½, ⅙ et le reste (hadith d'Ibn Masʿūd)", () => all((m) => {
    const { map, r } = shares({ daughter: 1, sonsDaughter: 1, fullSister: 1 }, m);
    expect(map).toEqual({ daughter: "1/2", sonsDaughter: "1/6", fullSister: "1/3" });
    expect(r.lines.find((l) => l.heir === "fullSister")!.reasons).toContain("sisters_with_daughters");
  }));
  it("deux filles excluent les petites-filles, sauf avec un petit-fils", () => all((m) => {
    expect(shares({ daughter: 2, sonsDaughter: 1, fullUncle: 1 }, m).map).toEqual({ daughter: "2/3", fullUncle: "1/3" });
    expect(shares({ daughter: 2, sonsDaughter: 1, sonsSon: 1 }, m).map).toEqual({ daughter: "2/3", sonsSon: "2/9", sonsDaughter: "1/9" });
  }));
  it("les frères exclus par le père ramènent quand même la mère au sixième", () => all((m) => {
    const { map, r } = shares({ father: 1, mother: 1, fullBrother: 2 }, m);
    expect(map).toEqual({ father: "5/6", mother: "1/6" });
    expect(r.excluded.map((e) => e.heir)).toEqual(["fullBrother"]);
  }));
  it("frères et sœurs utérins : à parts égales, homme = femme", () => all((m) => {
    expect(shares({ mother: 1, uterineBrother: 1, uterineSister: 1, fullUncle: 1 }, m).map)
      .toEqual({ mother: "1/6", uterineBrother: "1/6", uterineSister: "1/6", fullUncle: "1/2" });
  }));
  it("père avec des filles seulement : sixième + reste", () => all((m) => {
    expect(shares({ daughter: 1, father: 1 }, m).map).toEqual({ daughter: "1/2", father: "1/2" });
  }));
  it("sœur consanguine avec une sœur germaine : le sixième pour compléter les deux tiers", () => all((m) => {
    expect(shares({ fullSister: 1, patSister: 2, fullUncle: 1 }, m).map).toEqual({ fullSister: "1/2", patSister: "1/6", fullUncle: "1/3" });
  }));
  it("épouses multiples : le huitième partagé", () => all((m) => {
    const { r } = shares({ wife: 4, son: 1 }, m);
    expect(str(r.lines[0].share)).toBe("1/8");
    expect(str(r.lines[0].perHead)).toBe("1/32");
  }));
});

describe("points où les écoles divergent", () => {
  it("radd : mère et fille — Trésor public seulement chez les chafiites (avis ancien) ou chez les malikites s'il est tenu par un imam juste", () => {
    for (const m of ["hanafi", "hanbali", "maliki"] as Madhhab[]) {
      const { map, r } = shares({ mother: 1, daughter: 1 }, m);
      expect(map).toEqual({ daughter: "3/4", mother: "1/4" });
      expect(r.radd).toBe(true);
    }
    // Malikites avec un Trésor public juste (al-Ṭurṭūshī, repris dans al-Kawkab al-Munīr) ; chafiites par défaut
    for (const [m, option] of [["maliki", true], ["shafii", false]] as [Madhhab, boolean][]) {
      const { map, r } = shares({ mother: 1, daughter: 1 }, m, "male", option);
      expect(map).toEqual({ daughter: "1/2", mother: "1/6" });
      expect(str(r.treasury)).toBe("1/3");
      expect(r.treasuryReason).toBe("bayt_al_mal");
    }
    expect(shares({ mother: 1, daughter: 1 }, "shafii", "male", true).map).toEqual({ daughter: "3/4", mother: "1/4" });
  });
  it("Mālikiyya : le grand-père prend le tiers des utérins, le frère consanguin n'a rien (malikites seulement)", () => {
    const heirs = { husband: 1, mother: 1, grandfather: 1, uterineBrother: 2, patBrother: 1 };
    const { map, r } = shares(heirs, "maliki", "female");
    expect(map).toEqual({ husband: "1/2", mother: "1/6", grandfather: "1/3" });
    expect(r.special).toContain("malikiyya");
    expect(r.excluded.find((e) => e.heir === "patBrother")?.reason).toBe("malikiyya");
    expect(shares(heirs, "shafii", "female").map).toEqual({ husband: "1/2", mother: "1/6", grandfather: "1/6", patBrother: "1/6" });
    expect(shares(heirs, "hanafi", "female").map).toEqual({ husband: "1/2", mother: "1/6", grandfather: "1/3" });
  });
  it("radd sans le conjoint : époux et fille", () => {
    expect(shares({ husband: 1, daughter: 1 }, "hanafi", "female").map).toEqual({ husband: "1/4", daughter: "3/4" });
  });
  it("mushtaraka (ḥimāriyya) : les frères germains partagent le tiers des utérins chez malikites et chafiites", () => {
    const heirs = { husband: 1, mother: 1, uterineBrother: 2, fullBrother: 1 };
    for (const m of ["maliki", "shafii"] as Madhhab[]) {
      const { map, r } = shares(heirs, m, "female");
      expect(map).toEqual({ husband: "1/2", mother: "1/6", uterineBrother: "2/9", fullBrother: "1/9" });
      expect(r.special).toContain("mushtaraka");
    }
    for (const m of ["hanafi", "hanbali"] as Madhhab[]) {
      const { map, r } = shares(heirs, m, "female");
      expect(map).toEqual({ husband: "1/2", mother: "1/6", uterineBrother: "1/3" });
      expect(r.excluded.find((e) => e.heir === "fullBrother")?.reason).toBe("residue_empty");
    }
  });
  it("grand-père et frère germain : partage chez Zayd, exclusion chez Abū Ḥanīfa", () => {
    for (const m of ["maliki", "shafii", "hanbali"] as Madhhab[]) expect(shares({ grandfather: 1, fullBrother: 1 }, m).map).toEqual({ grandfather: "1/2", fullBrother: "1/2" });
    const { map, r } = shares({ grandfather: 1, fullBrother: 1 }, "hanafi");
    expect(map).toEqual({ grandfather: "1" });
    expect(r.special).toContain("hanafi_grandfather");
  });
  it("grand-père et trois frères : le tiers vaut mieux que le partage", () => {
    expect(shares({ grandfather: 1, fullBrother: 3 }, "maliki").map).toEqual({ grandfather: "1/3", fullBrother: "2/3" });
  });
  it("grand-père avec épouse, mère et un frère : partage du reste", () => {
    expect(shares({ wife: 1, mother: 1, grandfather: 1, fullBrother: 1 }, "shafii").map)
      .toEqual({ wife: "1/4", mother: "1/3", grandfather: "5/24", fullBrother: "5/24" });
  });
  it("muʿādda : le frère consanguin compte contre le grand-père puis s'efface devant le germain", () => {
    const { map, r } = shares({ grandfather: 1, fullBrother: 1, patBrother: 1 }, "hanbali");
    expect(map).toEqual({ grandfather: "1/3", fullBrother: "2/3" });
    expect(r.excluded.find((e) => e.heir === "patBrother")?.reason).toBe("muadda");
  });
  it("akdariyya : époux, mère, grand-père, sœur (base 27 : 9, 6, 8, 4)", () => {
    for (const m of ["maliki", "shafii", "hanbali"] as Madhhab[]) {
      const { map, r } = shares({ husband: 1, mother: 1, grandfather: 1, fullSister: 1 }, m, "female");
      expect(map).toEqual({ husband: "1/3", mother: "2/9", grandfather: "8/27", fullSister: "4/27" });
      expect(r.special).toContain("akdariyya");
    }
    expect(shares({ husband: 1, mother: 1, grandfather: 1, fullSister: 1 }, "hanafi", "female").map)
      .toEqual({ husband: "1/2", mother: "1/3", grandfather: "1/6" });
  });
  it("hanbalites : la mère du père hérite avec le père", () => {
    expect(shares({ father: 1, paternalGrandmother: 1, son: 1 }, "hanbali").map).toEqual({ father: "1/6", paternalGrandmother: "1/6", son: "2/3" });
    expect(shares({ father: 1, paternalGrandmother: 1, son: 1 }, "maliki").map).toEqual({ father: "1/6", son: "5/6" });
  });
});

describe("cohérence", () => {
  it("la somme des parts et du reliquat fait toujours 1", () => {
    const cases: Input["heirs"][] = [
      { wife: 2, son: 3, daughter: 2, mother: 1, father: 1 },
      { husband: 1, daughter: 3, sonsDaughter: 2, paternalGrandmother: 1, maternalGrandmother: 1, fullSister: 1 },
      { grandfather: 1, fullSister: 2, patBrother: 1, wife: 1 },
      { mother: 1, uterineSister: 3, patSister: 1, fullNephew: 2 },
      { wife: 1, patCousin: 4 },
      { husband: 1, maternalGrandmother: 1 },
    ];
    for (const heirs of cases) for (const m of MADHHABS) {
      const deceased = heirs.husband ? "female" : "male";
      const r = calculate({ deceased, heirs, madhhab: m });
      const total = r.lines.reduce((s, l) => s + l.share.n / l.share.d, 0) + r.treasury.n / r.treasury.d;
      expect(total, `${m} ${JSON.stringify(heirs)}`).toBeCloseTo(1, 10);
    }
  });
  it("refuse les combinaisons impossibles", () => {
    expect(calculate({ deceased: "male", heirs: { husband: 1 }, madhhab: "maliki" }).errors).toContain("husband_of_male");
    expect(calculate({ deceased: "male", heirs: { wife: 5 }, madhhab: "maliki" }).errors).toContain("count:wife");
  });
  it("succession nette : le legs est plafonné au tiers", () => {
    expect(netEstate(100000, 2000, 8000, 50000)).toEqual({ afterDebts: 90000, bequest: 30000, net: 60000, capped: true });
  });
});
