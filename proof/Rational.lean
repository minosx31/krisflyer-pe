/-!
# Exact model of `calc.js`

Each field and definition mirrors `evaluate` in `calc.js`, over core `Rat`.
The theorems are the claims the page shows the user:

* the verdict `premium` iff the fare gap is at most the break-even gap G*;
* "Worth up to S$X for Premium Economy" with X = economy fare + G*;
* "Net cost S$n/hr vs your S$k/hr";

each under exactly the guards `evaluate` enforces (`0 < 1 - c·p`, `0 < H`).
-/

structure Quote where
  economyFare : Rat
  premiumFare : Rat
  economyEarn : Rat
  premiumEarn : Rat
  miles : Rat
  hours : Rat
  legs : Rat
  k : Rat
  p : Rat
  c : Rat
  baggage : Rat

namespace Quote

def gap (q : Quote) : Rat := q.premiumFare - q.economyFare
def totalHours (q : Quote) : Rat := q.hours * q.legs
def extraFlightMiles (q : Quote) : Rat := q.miles * q.legs * (q.premiumEarn - q.economyEarn)
def netCost (q : Quote) : Rat :=
  q.gap - q.p * q.extraFlightMiles - q.p * q.c * q.gap - q.baggage
def comfortBudget (q : Quote) : Rat := q.k * q.totalHours
def breakEvenGap (q : Quote) : Rat :=
  (q.comfortBudget + q.p * q.extraFlightMiles + q.baggage) / (1 - q.c * q.p)

/-- `verdict === 'premium'` in `calc.js`. -/
def premiumWins (q : Quote) : Prop := q.netCost ≤ q.comfortBudget

instance (q : Quote) : Decidable q.premiumWins :=
  inferInstanceAs (Decidable (q.netCost ≤ q.comfortBudget))

end Quote

theorem Rat.le_div_iff' {x y d : Rat} (h : 0 < d) : x ≤ y / d ↔ x * d ≤ y := by
  have hd : y / d * d = y := Rat.div_mul_cancel (by grind)
  constructor
  · intro hx
    have := Rat.mul_le_mul_of_nonneg_right hx (Rat.le_of_lt h)
    rwa [hd] at this
  · intro hx
    rw [← hd] at hx
    exact Rat.le_of_mul_le_mul_right hx h

theorem Rat.div_le_iff' {x y d : Rat} (h : 0 < d) : x / d ≤ y ↔ x ≤ y * d := by
  have hd : x / d * d = x := Rat.div_mul_cancel (by grind)
  constructor
  · intro hx
    have := Rat.mul_le_mul_of_nonneg_right hx (Rat.le_of_lt h)
    rwa [hd] at this
  · intro hx
    rw [← hd] at hx
    exact Rat.le_of_mul_le_mul_right hx h

namespace Quote

/-- The rule, rearranged so the miles earned on the gap itself are accounted for. -/
theorem premiumWins_iff_scaled (q : Quote) :
    q.premiumWins ↔ q.gap * (1 - q.c * q.p) ≤ q.comfortBudget + q.p * q.extraFlightMiles + q.baggage := by
  unfold premiumWins netCost
  constructor <;> intro h <;> grind

/-- **Break-even theorem.** G* = (k·H + p·ΔM + B) / (1 − c·p) is the exact threshold. -/
theorem premiumWins_iff_gap (q : Quote) (hcp : 0 < 1 - q.c * q.p) :
    q.premiumWins ↔ q.gap ≤ q.breakEvenGap := by
  rw [premiumWins_iff_scaled, breakEvenGap, Rat.le_div_iff' hcp]

/-- The page's "Worth up to S$X" line, X = economy fare + G*. -/
theorem premiumWins_iff_fare (q : Quote) (hcp : 0 < 1 - q.c * q.p) :
    q.premiumWins ↔ q.premiumFare ≤ q.economyFare + q.breakEvenGap := by
  rw [premiumWins_iff_gap q hcp, gap]
  constructor <;> intro h <;> grind

/-- The page's "Net cost S$n/hr vs your S$k/hr" line. -/
theorem premiumWins_iff_perHour (q : Quote) (hH : 0 < q.totalHours) :
    q.premiumWins ↔ q.netCost / q.totalHours ≤ q.k := by
  rw [Rat.div_le_iff' hH, premiumWins, comfortBudget]

/-- At G = G* the user is exactly indifferent: net cost equals the comfort budget. -/
theorem netCost_at_breakEven (q : Quote) (hcp : 0 < 1 - q.c * q.p)
    (hG : q.gap = q.breakEvenGap) : q.netCost = q.comfortBudget := by
  have hs : q.breakEvenGap * (1 - q.c * q.p) = q.comfortBudget + q.p * q.extraFlightMiles + q.baggage :=
    Rat.div_mul_cancel (by grind)
  unfold netCost
  rw [hG]
  grind

/-- **Cheaper Premium Economy never flips the verdict to Economy**, provided c·p ≤ 1. -/
theorem premiumWins_of_cheaper (q : Quote) {f : Rat} (hcp : 0 ≤ 1 - q.c * q.p)
    (hf : f ≤ q.premiumFare) (h : q.premiumWins) : { q with premiumFare := f }.premiumWins := by
  have hm : 0 ≤ (q.premiumFare - f) * (1 - q.c * q.p) := Rat.mul_nonneg (by grind) hcp
  unfold premiumWins netCost comfortBudget gap extraFlightMiles totalHours at *
  grind

/-- Without c·p ≤ 1 the previous theorem is false: a cheaper Premium Economy fare
flips the verdict to Economy. So the guard in `calc.js` is necessary, not cosmetic. -/
theorem cheaper_can_lose_when_cp_gt_one :
    let q : Quote := ⟨100, 110, 1/2, 1, 0, 1, 1, 0, 1, 2, 0⟩
    q.premiumWins ∧ ¬ { q with premiumFare := 90 }.premiumWins := by
  decide +kernel

/-- **Longer flights never flip the verdict to Economy**, given k ≥ 0 and legs ≥ 0. -/
theorem premiumWins_of_longer (q : Quote) {h' : Rat} (hk : 0 ≤ q.k) (hl : 0 ≤ q.legs)
    (hh : q.hours ≤ h') (h : q.premiumWins) : { q with hours := h' }.premiumWins := by
  have hm : 0 ≤ q.k * ((h' - q.hours) * q.legs) := Rat.mul_nonneg hk (Rat.mul_nonneg (by grind) hl)
  unfold premiumWins netCost comfortBudget gap extraFlightMiles totalHours at *
  grind

/-- **The rounded-down ceiling the page shows is safe.** For a Premium Economy fare in
whole cents (`n` cents), Premium Economy wins iff `n` is at most the ceiling floored to
the cent, which is `premiumCeiling` in `calc.js`. -/
theorem premiumWins_iff_cents (q : Quote) (hcp : 0 < 1 - q.c * q.p) (n : Int)
    (hf : q.premiumFare = (n : Rat) / 100) :
    q.premiumWins ↔ n ≤ (100 * (q.economyFare + q.breakEvenGap)).floor := by
  rw [premiumWins_iff_fare q hcp, Rat.le_floor_iff, hf, Rat.div_le_iff' (by decide)]
  constructor <;> intro h <;> grind

/-- **The rounded-up net cost per hour the page shows is safe.** For k in whole cents
(`m` cents), Premium Economy wins iff the per-hour net cost rounded up to the cent,
`netPerHourCeiling` in `calc.js`, is at most k. -/
theorem premiumWins_iff_perHour_cents (q : Quote) (hH : 0 < q.totalHours) (m : Int)
    (hk : q.k = (m : Rat) / 100) :
    q.premiumWins ↔ -(-(100 * (q.netCost / q.totalHours))).floor ≤ m := by
  rw [premiumWins_iff_perHour q hH, hk, Rat.le_div_iff' (by decide)]
  have := @Rat.le_floor_iff (-m) (-(100 * (q.netCost / q.totalHours)))
  constructor <;> intro h <;> grind

end Quote

/-! ## The page's defaults: k = 50, p = 0.017, c = 3, Lite vs Premium Economy Lite, return -/

def siteQuote (eco pe miles hours : Rat) : Quote :=
  ⟨eco, pe, 1/2, 1, miles, hours, 2, 50, 17/1000, 3, 0⟩

example : ¬ (siteQuote 728 1988 3300 7).premiumWins := by decide +kernel
example : (siteQuote 728 1988 3300 7).breakEvenGap = 756100 / 949 := by decide +kernel
example : (siteQuote 1040 2200 6350 13).premiumWins := by decide +kernel
example : ¬ (siteQuote 1040 2800 6350 13).premiumWins := by decide +kernel
example : ¬ (siteQuote 1468 3168 5250 10).premiumWins := by decide +kernel
