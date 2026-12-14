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

### How the proof works

1. **Model.** `Quote` has one field per input of `evaluate` in `calc.js`, and each definition (`gap`, `extraFlightMiles`, `netCost`, `comfortBudget`, `breakEvenGap`) copies one line of it. The rule itself is the definition `premiumWins := netCost ≤ comfortBudget`.
2. **Collect the gap terms.** G appears twice in the net cost, once as the fare and once inside the card miles p·c·G. Collecting both gives an equivalent inequality, G·(1 − c·p) ≤ k·H + p·ΔM + B. This step is plain linear algebra, which `grind` checks.
3. **Divide.** Dividing both sides by (1 − c·p) keeps the inequality's direction only when 1 − c·p > 0. That is why the theorem has this hypothesis and why `calc.js` rejects inputs that break it. The result is G ≤ G\*.
4. **The lines the page shows.**
   - "Worth up to" is the same inequality with the Economy fare added to both sides.
   - "Per hour" divides by H, which is safe because H > 0.
   - At G = G\* the two sides are equal, which is why a tie counts as a win for Premium Economy.
5. **Monotonicity.**
   - Lowering the Premium Economy fare lowers the net cost by (old − new)·(1 − c·p), which is never negative when c·p ≤ 1.
   - A longer flight raises the comfort budget by k·(extra hours)·legs, which is never negative when k ≥ 0.
6. **The guard is necessary.** With c·p = 2, the concrete quote in `cheaper_can_lose_when_cp_gt_one` shows a cheaper fare losing.
7. **Rounding.** Core Lean's `Rat.le_floor_iff` says that for a whole number n, n ≤ ⌊x⌋ exactly when n ≤ x. With fares counted in cents, this makes the cent-rounded ceiling and per-hour figure equivalent to the exact rule.
8. **Worked examples.** Tokyo, Europe and Auckland at the page's defaults are checked by computation in the Lean kernel.

The proofs rely only on the Lean kernel and its three standard axioms (`propext`, `Classical.choice`, `Quot.sound`). There is no `sorry` and no `native_decide`.

Lean does not read JavaScript. Two things tie the proofs to the page:

- `calc.js` decides the verdict in exact fractions, the same arithmetic as the model, rather than floating point.
- `crosscheck.js` confirms it agrees with the Lean model on 34,848 generated cases.

```sh
cd proof && lake build                          # checks every proof
(cd proof && lake exe vectors) | bun crosscheck.js   # calc.js vs the Lean model, 34,848 cases
bun test                                         # behaviour tests for calc.js
```

`calc.js` decides the verdict and the rounded thresholds in exact rational arithmetic, so it computes what the proofs are about rather than a floating-point approximation.
