import { evaluate, ROUTES, DEFAULTS } from './calc.js';

const rat = (s) => { const [n, d] = s.split('/').map(Number); return n / d; };
const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));

const lines = (await Bun.stdin.text()).trim().split('\n');
let mismatches = 0;
for (const line of lines) {
  const v = JSON.parse(line);
  const r = evaluate({
    economyFare: rat(v.economyFare), premiumFare: rat(v.premiumFare),
    economyType: v.economyType, premiumType: v.premiumType,
    miles: ROUTES[v.route].miles, hours: ROUTES[v.route].hours, legs: v.legs,
    k: rat(v.k), p: DEFAULTS.p, c: DEFAULTS.c, baggage: rat(v.baggage),
  });
  const ok = r.verdict === v.verdict && close(r.breakEvenGap, rat(v.breakEvenGap)) && close(r.netCost, rat(v.netCost));
  if (!ok && mismatches++ < 5) console.log('mismatch', line, r.verdict, r.breakEvenGap, r.netCost);
}
console.log(`${lines.length} Lean vectors, ${mismatches} mismatches`);
process.exit(mismatches ? 1 : 0);
