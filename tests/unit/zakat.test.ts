import { describe, expect, it } from "vitest";
import { calcCrops, cropZakatable, calcFitr, calcIncome, calcLivestock, calcWealth, camelsDue, cattleDue, emptyInput, sheepDue } from "@/lib/zakat/engine";

const w = (over: Partial<ReturnType<typeof emptyInput>["wealth"]>) => ({ ...emptyInput().wealth, goldPrice: 100, silverPrice: 1, ...over });

describe("biens monétaires", () => {
  it("2,5 % au-delà du nisab (85 g d'or), rien en dessous", () => {
    expect(calcWealth("maliki", w({ cash: 10000 })).due).toBe(250);
    expect(calcWealth("maliki", w({ cash: 8000 })).due).toBe(0);        // nisab or = 8 500
  });
  it("nisab argent : plus bas, donc la zakat est due plus tôt", () => {
    expect(calcWealth("hanafi", w({ cash: 1000, nisabBasis: "silver" })).due).toBe(25);   // nisab = 595
  });
  it("bijoux portés : soumis chez les hanafites seulement", () => {
    const x = { jewelryGrams: 120, jewelryKarat: 24 as const };
    expect(calcWealth("hanafi", w(x)).due).toBe(300);
    for (const m of ["maliki", "shafii", "hanbali"] as const) expect(calcWealth(m, w(x)).due).toBe(0);
  });
  it("or de 18 carats compté en or pur", () => {
    expect(calcWealth("maliki", w({ goldGrams: 120, goldKarat: 18 })).goldPure).toBe(90);
  });
  it("dettes déduites, sauf chez les chafiites", () => {
    expect(calcWealth("hanbali", w({ cash: 10000, debts: 2000 })).due).toBe(0);
    expect(calcWealth("shafii", w({ cash: 10000, debts: 2000 })).due).toBe(250);
  });
  it("chafiites : l'or et l'argent ne se complètent pas", () => {
    const x = { goldGrams: 60, goldKarat: 24 as const, silverGrams: 400 };
    expect(calcWealth("shafii", w({ ...x, silverPrice: 15 })).due).toBe(0);
    expect(calcWealth("maliki", w({ ...x, silverPrice: 15 })).due).toBe(300);   // 6000 + 6000 ≥ 8500
  });
  it("année lunaire non écoulée : rien n'est dû", () => {
    expect(calcWealth("maliki", w({ cash: 10000, hawlComplete: false })).due).toBe(0);
  });
  it("prix manquant signalé", () => {
    expect(calcWealth("maliki", { ...emptyInput().wealth, cash: 10000 }).missingPrice).toBe(true);
  });
});

describe("bétail", () => {
  it("chameaux selon la lettre d'Abū Bakr", () => {
    expect(camelsDue(4, "maliki")).toEqual([]);
    expect(camelsDue(12, "maliki")).toEqual([{ kind: "sheep", count: 2 }]);
    expect(camelsDue(30, "maliki")).toEqual([{ kind: "bintMakhad", count: 1 }]);
    expect(camelsDue(80, "maliki")).toEqual([{ kind: "bintLabun", count: 2 }]);
    expect(camelsDue(130, "shafii")).toEqual([{ kind: "bintLabun", count: 2 }, { kind: "hiqqa", count: 1 }]);
    expect(camelsDue(200, "hanbali")).toEqual([{ kind: "hiqqa", count: 4 }]);
  });
  it("chameaux au-delà de 120 chez les hanafites (reprise du barème)", () => {
    expect(camelsDue(130, "hanafi")).toEqual([{ kind: "hiqqa", count: 2 }, { kind: "sheep", count: 2 }]);
    expect(camelsDue(150, "hanafi")).toEqual([{ kind: "hiqqa", count: 3 }]);
  });
  it("bovins et ovins", () => {
    expect(cattleDue(35)).toEqual([{ kind: "tabi", count: 1 }]);
    expect(cattleDue(70)).toEqual([{ kind: "tabi", count: 1 }, { kind: "musinna", count: 1 }]);
    expect(sheepDue(130)).toEqual([{ kind: "sheep", count: 2 }]);
    expect(sheepDue(500)).toEqual([{ kind: "sheep", count: 5 }]);
  });
  it("bêtes nourries : soumises chez les malikites seulement", () => {
    expect(calcLivestock("maliki", { camels: 0, cattle: 0, sheep: 50, fed: true }).any).toBe(true);
    expect(calcLivestock("shafii", { camels: 0, cattle: 0, sheep: 50, fed: true }).exemptFed).toBe(true);
  });
});

describe("récoltes", () => {
  it("10 %, 5 % ou 7,5 % selon l'arrosage ; pas de nisab chez les hanafites", () => {
    expect(calcCrops("maliki", { kg: 1000, watering: "rain", pricePerKg: 0 }).dueKg).toBe(100);
    expect(calcCrops("maliki", { kg: 1000, watering: "irrigated", pricePerKg: 0 }).dueKg).toBe(50);
    expect(calcCrops("maliki", { kg: 500, watering: "rain", pricePerKg: 0 }).dueKg).toBe(0);
    expect(calcCrops("qaradawi", { kg: 646, watering: "rain", pricePerKg: 0 }).dueKg).toBe(0);   // nisab 647 kg
    expect(calcCrops("qaradawi", { kg: 700, watering: "rain", pricePerKg: 0 }).dueKg).toBe(70);
    expect(calcCrops("hanafi", { kg: 500, watering: "mixed", pricePerKg: 2 }).dueValue).toBe(75);
  });
});

describe("avis d'al-Qaraḍāwī (Fiqh al-Zakāt)", () => {
  it("bijoux portés exemptés, dettes déduites, nisab de l'or", () => {
    expect(calcWealth("qaradawi", w({ jewelryGrams: 120, jewelryKarat: 24 })).due).toBe(0);
    expect(calcWealth("qaradawi", w({ cash: 10000, debts: 2000 })).due).toBe(0);
  });
  it("salaires : 2,5 % à l'encaissement s'ils atteignent le nisab de l'or ; revenus locatifs : 10 % du net ou 5 % du brut", () => {
    expect(calcIncome("qaradawi", { salary: 12000, rentNet: 0, rentGross: 0 }, 100)).toMatchObject({ salaryDue: 300, salaryReached: true });
    expect(calcIncome("qaradawi", { salary: 8000, rentNet: 0, rentGross: 0 }, 100).salaryDue).toBe(0);
    expect(calcIncome("qaradawi", { salary: 0, rentNet: 9000, rentGross: 0 }, 100).rentDue).toBe(900);
    expect(calcIncome("qaradawi", { salary: 0, rentNet: 0, rentGross: 20000 }, 100).rentDue).toBe(1000);
    expect(calcIncome("maliki", { salary: 12000, rentNet: 9000, rentGross: 0 }, 100)).toMatchObject({ applies: false, due: 0 });
  });
  it("bêtes au pâturage seulement ; zakat al-fitr en argent permise", () => {
    expect(calcLivestock("qaradawi", { camels: 0, cattle: 0, sheep: 50, fed: true }).exemptFed).toBe(true);
    expect(calcFitr("qaradawi", { persons: 2, pricePerKg: 1 }).moneyAllowed).toBe(true);
    expect(calcFitr("maliki", { persons: 2, pricePerKg: 1 }).moneyAllowed).toBe(false);
  });
});

describe("nature de la récolte", () => {
  it("arachide : soumise chez les malikites par précaution (Seydi El Hadji Malick Sy), pas chez les chafiites", () => {
    expect(calcCrops("maliki", { kg: 1000, watering: "rain", pricePerKg: 0, kind: "groundnut" }).dueKg).toBe(100);
    expect(calcCrops("shafii", { kg: 1000, watering: "rain", pricePerKg: 0, kind: "groundnut" })).toMatchObject({ dueKg: 0, zakatable: false });
  });
  it("fruits et légumes : seulement chez les hanafites et selon al-Qaraḍāwī", () => {
    expect(cropZakatable("hanafi", "fruitsVeg")).toBe(true);
    expect(cropZakatable("qaradawi", "fruitsVeg")).toBe(true);
    for (const m of ["maliki", "shafii", "hanbali"] as const) expect(cropZakatable(m, "fruitsVeg")).toBe(false);
  });
  it("oléagineux (sésame, olives) : pas chez les chafiites", () => {
    expect(cropZakatable("maliki", "oilseeds")).toBe(true);
    expect(cropZakatable("shafii", "oilseeds")).toBe(false);
  });
});
