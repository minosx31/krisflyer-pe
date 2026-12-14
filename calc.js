export const ROUTES = {
  tokyo: { label: 'Tokyo', miles: 3300, hours: 7 },
  osaka: { label: 'Osaka', miles: 3000, hours: 6.5 },
  seoul: { label: 'Seoul', miles: 2880, hours: 6.5 },
  melbourne: { label: 'Melbourne', miles: 3750, hours: 7.5 },
  sydney: { label: 'Sydney', miles: 3900, hours: 8 },
  perth: { label: 'Perth', miles: 2430, hours: 5 },
  auckland: { label: 'Auckland', miles: 5250, hours: 10 },
  europe: { label: 'Frankfurt / Zurich', miles: 6350, hours: 13 },
  la: { label: 'Los Angeles', miles: 8770, hours: 15.5 },
  sf: { label: 'San Francisco', miles: 8450, hours: 16 },
  newyork: { label: 'New York', miles: 9530, hours: 18.5 },
};

export const ECONOMY_FARES = {
  lite: { label: 'Lite', earn: 0.5 },
  value: { label: 'Value', earn: 0.5 },
  standard: { label: 'Standard', earn: 0.75 },
  flexi: { label: 'Flexi', earn: 1.0 },
};

export const PREMIUM_FARES = {
  lite: { label: 'Lite', earn: 1.0 },
  standard: { label: 'Standard', earn: 1.0 },
  flexi: { label: 'Flexi', earn: 1.25 },
};

export const DEFAULTS = { k: 50, p: 0.017, c: 3, baggage: 0 };

const exact = (x) => {
  const [mantissa, exp = '0'] = String(x).toLowerCase().split('e');
  const [int, frac = ''] = mantissa.replace('-', '').split('.');
  const sign = mantissa.startsWith('-') ? -1n : 1n;
  const shift = Number(exp) - frac.length;
  const n = sign * BigInt(int + frac);
  return shift >= 0 ? { n: n * 10n ** BigInt(shift), d: 1n } : { n, d: 10n ** BigInt(-shift) };
};
const add = (a, b) => ({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
const neg = (a) => ({ n: -a.n, d: a.d });
const sub = (a, b) => add(a, neg(b));
const mul = (a, b) => ({ n: a.n * b.n, d: a.d * b.d });
const div = (a, b) => (b.n < 0n ? { n: -a.n * b.d, d: -b.n * a.d } : { n: a.n * b.d, d: b.n * a.d });
const le = (a, b) => a.n * b.d <= b.n * a.d;
const ZERO = exact(0);
const ONE = exact(1);
const floorCents = ({ n, d }) => {
  const m = n * 100n;
  return Number(m >= 0n ? m / d : -((-m + d - 1n) / d)) / 100;
};
const ceilCents = (a) => -floorCents(neg(a));

export function evaluate(input) {
  const { economyFare, premiumFare, economyType, premiumType, miles, hours, legs, k, p, c, baggage } = input;
  const economy = ECONOMY_FARES[economyType];
  const premium = PREMIUM_FARES[premiumType];
  if (!economy) throw new Error(`Unknown economy fare type: ${economyType}`);
  if (!premium) throw new Error(`Unknown premium economy fare type: ${premiumType}`);

  const H = hours * legs;
  if (![economyFare, premiumFare, miles, hours, legs, k, p, c, baggage].every(Number.isFinite)) {
    throw new Error('All inputs must be numbers.');
  }
  const x = Object.fromEntries(
    Object.entries({ economyFare, premiumFare, miles, hours, legs, k, p, c, baggage }).map(([key, v]) => [key, exact(v)]),
  );
  const exactH = mul(x.hours, x.legs);
  const oneMinusCp = sub(ONE, mul(x.c, x.p));
  if (le(exactH, ZERO)) throw new Error('Flight hours must be greater than zero.');
  if (le(oneMinusCp, ZERO)) throw new Error('Card miles value (c × p) must be below S$1 per S$1 spent.');

  const exactGap = sub(x.premiumFare, x.economyFare);
  const exactMiles = mul(mul(x.miles, x.legs), sub(exact(premium.earn), exact(economy.earn)));
  const exactNet = sub(sub(sub(exactGap, mul(x.p, exactMiles)), mul(mul(x.p, x.c), exactGap)), x.baggage);
  const exactBudget = mul(x.k, exactH);
  const exactBreakEven = div(add(add(exactBudget, mul(x.p, exactMiles)), x.baggage), oneMinusCp);

  const G = premiumFare - economyFare;
  const extraFlightMiles = miles * legs * (premium.earn - economy.earn);
  const flightMilesValue = p * extraFlightMiles;
  const cardMilesValue = p * c * G;
  const netCost = G - flightMilesValue - cardMilesValue - baggage;
  const comfortBudget = k * H;
  const breakEvenGap = (comfortBudget + flightMilesValue + baggage) / (1 - c * p);

  return {
    gap: G,
    hours: H,
    extraFlightMiles,
    flightMilesValue,
    cardMilesValue,
    baggage,
    netCost,
    comfortBudget,
    netPerHour: netCost / H,
    breakEvenGap,
    maxPremiumFare: economyFare + breakEvenGap,
    verdict: le(exactNet, exactBudget) ? 'premium' : 'economy',
    premiumCeiling: floorCents(add(x.economyFare, exactBreakEven)),
    breakEvenCeiling: floorCents(exactBreakEven),
    netPerHourCeiling: ceilCents(div(exactNet, exactH)),
    margin: comfortBudget - netCost,
  };
}
