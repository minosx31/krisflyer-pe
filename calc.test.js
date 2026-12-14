import { describe, expect, test } from 'bun:test';
import { DEFAULTS, ROUTES, evaluate } from './calc.js';

const trip = (route, economyFare, premiumFare, overrides = {}) => ({
  economyFare,
  premiumFare,
  economyType: 'lite',
  premiumType: 'lite',
  miles: ROUTES[route].miles,
  hours: ROUTES[route].hours,
  legs: 2,
  ...DEFAULTS,
  ...overrides,
});

describe('worked examples', () => {
  test('Tokyo return Lite vs PE Lite favours economy', () => {
    const r = evaluate(trip('tokyo', 728, 1988));
    expect(r.gap).toBe(1260);
    expect(r.extraFlightMiles).toBe(3300);
    expect(r.verdict).toBe('economy');
    expect(r.breakEvenGap).toBeCloseTo(796.73, 2);
  });

  test('Europe return favours premium', () => {
    const r = evaluate(trip('europe', 1040, 2340));
    expect(r.verdict).toBe('premium');
    expect(r.breakEvenGap).toBeCloseTo(1483.6, 1);
  });

  test('Auckland return favours economy', () => {
    expect(evaluate(trip('auckland', 1468, 3168)).verdict).toBe('economy');
  });

  test('PE cheaper than economy favours premium', () => {
    expect(evaluate(trip('tokyo', 900, 800)).verdict).toBe('premium');
  });
});

describe('break-even consistency', () => {
  test.each(Object.keys(ROUTES))('verdict matches gap <= G* on %s', (route) => {
    for (let gap = 0; gap <= 3000; gap += 10) {
      const r = evaluate(trip(route, 500, 500 + gap, { baggage: 40 }));
      expect(r.verdict === 'premium').toBe(gap <= r.breakEvenGap + 1e-9);
    }
  });

  test('maxPremiumFare is economy fare plus break-even gap', () => {
    const r = evaluate(trip('tokyo', 728, 1988));
    expect(r.maxPremiumFare).toBeCloseTo(728 + r.breakEvenGap, 9);
  });
});

describe('monotonicity', () => {
  test('more hours never flips premium to economy', () => {
    let seen = false;
    for (let hours = 1; hours <= 30; hours += 0.5) {
      const premium = evaluate(trip('tokyo', 728, 1988, { hours })).verdict === 'premium';
      if (seen) expect(premium).toBe(true);
      seen = seen || premium;
    }
    expect(seen).toBe(true);
  });

  test('smaller gap never flips premium to economy', () => {
    let seen = false;
    for (let gap = 3000; gap >= 0; gap -= 10) {
      const premium = evaluate(trip('tokyo', 728, 728 + gap)).verdict === 'premium';
      if (seen) expect(premium).toBe(true);
      seen = seen || premium;
    }
    expect(seen).toBe(true);
  });
});

describe('boundary validation', () => {
  test('c*p >= 1 throws', () => {
    expect(() => evaluate(trip('tokyo', 728, 1988, { c: 100, p: 0.01 }))).toThrow();
    expect(() => evaluate(trip('tokyo', 728, 1988, { c: 200, p: 0.01 }))).toThrow();
  });

  test('zero hours throws', () => {
    expect(() => evaluate(trip('tokyo', 728, 1988, { hours: 0 }))).toThrow();
  });

  test('non-finite input throws', () => {
    expect(() => evaluate(trip('tokyo', NaN, 1988))).toThrow();
    expect(() => evaluate(trip('tokyo', 728, Infinity))).toThrow();
  });
});

describe('displayed thresholds agree with the verdict', () => {
  test('an exact tie at G* is premium, one cent more is economy', () => {
    const tie = { economyType: 'value', legs: 1, k: 162.6, baggage: 137 };
    const r = evaluate(trip('sydney', 1252.8, 2802.8, tie));
    expect(r.breakEvenCeiling).toBe(1550);
    expect(r.premiumCeiling).toBe(2802.8);
    expect(r.verdict).toBe('premium');
    expect(evaluate(trip('sydney', 1252.8, 2802.81, tie)).verdict).toBe('economy');
  });

  test('premiumCeiling wins and one cent above loses, on random cent-valued quotes', () => {
    const routes = Object.keys(ROUTES);
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 20000; i++) {
      const base = trip(routes[i % routes.length], Math.round(rand() * 300000) / 100, 0, {
        legs: 1 + (i % 2),
        k: Math.round(rand() * 20000) / 100,
        baggage: Math.round(rand() * 200),
      });
      const { premiumCeiling } = evaluate(base);
      expect(evaluate({ ...base, premiumFare: premiumCeiling }).verdict).toBe('premium');
      expect(evaluate({ ...base, premiumFare: Math.round(premiumCeiling * 100 + 1) / 100 }).verdict).toBe('economy');
    }
  });

  test('rounded-up net cost per hour never exceeds k when premium wins', () => {
    const r = evaluate(trip('tokyo', 728, 1988, { k: 81.43 }));
    expect(r.verdict).toBe('premium');
    expect(r.netPerHourCeiling).toBeLessThanOrEqual(81.43);
  });
});
