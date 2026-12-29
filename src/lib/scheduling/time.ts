/**
 * Dates & fuseaux horaires sans dépendance externe.
 * Les créneaux sont définis en heure locale du groupe (ex. 19:00 Europe/Paris) et convertis en instants UTC.
 */
export type DayStr = string; // "YYYY-MM-DD"

/** Décalage (ms) entre l'heure locale du fuseau et UTC à un instant donné */
export function tzOffsetMs(at: Date, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const g = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - at.getTime();
}

/** « 2027-01-05 » + « 19:00 » à Paris → instant UTC (gère les changements d'heure) */
export function zonedToUtc(day: DayStr, time: string, tz: string) {
  const [y, m, d] = day.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const naive = Date.UTC(y, m - 1, d, h, mi);
  const off = tzOffsetMs(new Date(naive), tz);
  let utc = naive - off;
  const off2 = tzOffsetMs(new Date(utc), tz);
  if (off2 !== off) utc = naive - off2;
  return new Date(utc);
}

export const dayOf = (at: Date, tz: string): DayStr =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);

export function addDays(day: DayStr, n: number): DayStr {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 1 = lundi … 7 = dimanche */
export function isoWeekday(day: DayStr) {
  const [y, m, d] = day.split("-").map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 ? 7 : w;
}

export const mondayOf = (day: DayStr) => addDays(day, 1 - isoWeekday(day));

export type Rule = { weekday: number; start_time: string; duration_min: number; starts_on: DayStr; ends_on: DayStr };
export type Closure = { starts_on: DayStr; ends_on: DayStr };

/** Occurrences d'un créneau hebdomadaire entre deux dates, hors fermetures de l'académie */
export function generateOccurrences(rule: Rule, tz: string, closures: Closure[], from: DayStr, to: DayStr, max = 200) {
  const out: { starts_at: string; ends_at: string; day: DayStr }[] = [];
  let day = rule.starts_on > from ? rule.starts_on : from;
  const end = rule.ends_on < to ? rule.ends_on : to;
  day = addDays(day, (rule.weekday - isoWeekday(day) + 7) % 7);
  while (day <= end && out.length < max) {
    if (!closures.some((c) => day >= c.starts_on && day <= c.ends_on)) {
      const start = zonedToUtc(day, rule.start_time.slice(0, 5), tz);
      out.push({ day, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + rule.duration_min * 60_000).toISOString() });
    }
    day = addDays(day, 7);
  }
  return out;
}
