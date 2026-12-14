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
  if (H <= 0) throw new Error('Flight hours must be greater than zero.');
  if (1 - c * p <= 0) throw new Error('Card miles value (c × p) must be below S$1 per S$1 spent.');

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
    verdict: netCost <= comfortBudget ? 'premium' : 'economy',
    margin: comfortBudget - netCost,
  };
}
