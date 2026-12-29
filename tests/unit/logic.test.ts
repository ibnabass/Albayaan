import { describe, expect, it } from "vitest";
import { zonedToUtc, generateOccurrences, addDays, isoWeekday } from "@/lib/scheduling/time";
import { recommendLevel } from "@/lib/enrolment/placement";
import { toMinor, fromMinor } from "@/lib/pricing";
import { fill } from "@/lib/comm/types";

describe("time zones", () => {
  it("converts Paris local time to UTC in winter and summer", () => {
    expect(zonedToUtc("2027-01-12", "19:00", "Europe/Paris").toISOString()).toBe("2027-01-12T18:00:00.000Z");
    expect(zonedToUtc("2027-07-12", "19:00", "Europe/Paris").toISOString()).toBe("2027-07-12T17:00:00.000Z");
  });
  it("handles zones without daylight saving", () => {
    expect(zonedToUtc("2027-07-12", "19:00", "Africa/Dakar").toISOString()).toBe("2027-07-12T19:00:00.000Z");
  });
  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(isoWeekday("2026-12-21")).toBe(1);
  });
  it("generates weekly sessions and skips closures", () => {
    const rule = { weekday: 2, start_time: "19:00", duration_min: 60 } as never;
    const closures = [{ starts_on: "2027-01-12", ends_on: "2027-01-12" }] as never;
    const occ = generateOccurrences(rule, "Europe/Paris", closures, "2027-01-04", "2027-01-31");
    const days = occ.map((o: { starts_at: Date | string }) => new Date(o.starts_at).toISOString().slice(0, 10));
    expect(days).toEqual(["2027-01-05", "2027-01-19", "2027-01-26"]);
  });
});

describe("placement", () => {
  it("recommends the highest level mastered", () => {
    expect(recommendLevel({ 1: [2, 2], 2: [2, 2], 3: [0, 2], 4: [0, 2] })).toBe(3);
    expect(recommendLevel({ 1: [0, 2], 2: [0, 2], 3: [0, 2], 4: [0, 2] })).toBe(1);
  });
  it("respects the levels offered by the programme", () => {
    expect(recommendLevel({ 1: [2, 2], 2: [2, 2], 3: [2, 2], 4: [2, 2] }, [1, 2])).toBeLessThanOrEqual(2);
  });
});

describe("prices", () => {
  it("converts to and from minor units", () => {
    expect(toMinor(49, "EUR")).toBe(4900);
    expect(toMinor(25000, "XOF")).toBe(25000);
    expect(fromMinor(7900, "EUR")).toBe(79);
  });
});

describe("notification templates", () => {
  it("fills placeholders", () => {
    expect(fill("{name} demande la suppression de son compte.", { name: "Fatou" }, "fr", "Europe/Paris")).toBe("Fatou demande la suppression de son compte.");
  });
});
