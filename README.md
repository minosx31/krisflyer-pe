# Economy or Premium Economy?

A calculator for Singapore Airlines fares: enter the Economy and Premium Economy prices for a route and it says which is the better value.

Live page: https://minosx31.github.io/krisflyer-pe/

An independent estimate, not an official Singapore Airlines tool.

## The rule

- G = Premium Economy fare − Economy fare
- ΔM = extra flight miles = one-way miles × legs × (Premium earn rate − Economy earn rate)
- Net cost N = G − p·ΔM − p·c·G − B
- Premium Economy wins ⇔ N ≤ k·H
- Equivalently G ≤ G\* = (k·H + p·ΔM + B) / (1 − c·p), whenever c·p < 1

Here p is S$ per mile, c is card miles per S$, B is baggage fees avoided, k is what an hour of comfort is worth, and H is total flight hours.

## Proofs

`proof/Rational.lean` models `calc.js` exactly over Lean's core `Rat`, with no Mathlib. It proves that:

- the verdict matches the break-even gap;
- the "worth up to" fare matches the verdict;
- the per-hour comparison matches the verdict;
- the cent-rounded numbers the page shows match the verdict;
- G = G\* is exact indifference;
- a cheaper Premium Economy fare and a longer flight never flip the verdict to Economy, with the hypotheses each one needs;
- the c·p < 1 guard is necessary, by counterexample.

`proof/PremiumEconomy.lean` is the original integer model.

```sh
cd proof && lake build                          # checks every proof
(cd proof && lake exe vectors) | bun crosscheck.js   # calc.js vs the Lean model, 34,848 cases
bun test                                         # behaviour tests for calc.js
```

`calc.js` decides the verdict and the rounded thresholds in exact rational arithmetic, so it computes what the proofs are about rather than a floating-point approximation.
