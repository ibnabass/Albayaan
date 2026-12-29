/** Fractions exactes (numérateur / dénominateur entiers), toujours réduites. */
export type Frac = { n: number; d: number };

const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

export const F = (n: number, d = 1): Frac => {
  if (d === 0) throw new Error("division by zero");
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
};
export const ZERO = F(0);
export const ONE = F(1);
export const add = (a: Frac, b: Frac) => F(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Frac, b: Frac) => F(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Frac, b: Frac) => F(a.n * b.n, a.d * b.d);
export const div = (a: Frac, b: Frac) => F(a.n * b.d, a.d * b.n);
export const cmp = (a: Frac, b: Frac) => a.n * b.d - b.n * a.d;
export const max = (...xs: Frac[]) => xs.reduce((m, x) => (cmp(x, m) > 0 ? x : m));
export const sum = (xs: Frac[]) => xs.reduce(add, ZERO);
export const isZero = (a: Frac) => a.n === 0;
export const eq = (a: Frac, b: Frac) => cmp(a, b) === 0;
export const toNumber = (a: Frac) => a.n / a.d;
export const str = (a: Frac) => (a.d === 1 ? String(a.n) : `${a.n}/${a.d}`);
