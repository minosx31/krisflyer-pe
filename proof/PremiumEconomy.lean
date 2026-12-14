/-!
# When is Premium Economy worth it over Economy?

All money is in whole S$, time in whole flight hours.

  G = gap      : Premium Economy fare − Economy fare
  H = hours    : total flight hours covered by the upgrade
  V = milesVal : S$ value of the extra miles earned
                 (extra flight miles + extra card miles on the gap) × value per mile
  B = bagSave  : excess-baggage fees you avoid thanks to the bigger allowance
  k            : what one hour of extra comfort is worth to you (S$/hour)

Net cost of upgrading:  N = G − V − B
Decision rule:          upgrade  ⇔  N ≤ k · H      (net cost per hour ≤ k)
Break-even gap:         G* = k · H + V + B, with V held fixed. V really grows with G
                        (card miles on the gap), so the true threshold is
                        G* = (k·H + p·ΔM + B) / (1 − c·p), proved in `Rational.lean`.

Plain Lean 4, no Mathlib.
-/

structure Trip where
  gap      : Int
  hours    : Int
  milesVal : Int
  bagSave  : Int

/-- What the upgrade really costs after miles and baggage savings. -/
def netCost (t : Trip) : Int := t.gap - t.milesVal - t.bagSave

/-- Premium Economy is worth it when the net cost is at most `k` per flight hour. -/
def worthIt (k : Int) (t : Trip) : Prop := netCost t ≤ k * t.hours

instance (k : Int) (t : Trip) : Decidable (worthIt k t) :=
  inferInstanceAs (Decidable (netCost t ≤ k * t.hours))

/-- **Break-even theorem.** Upgrading is worth it exactly when the fare gap is
at most `k·H + V + B`. This is the number to compare against on the booking page. -/
theorem worthIt_iff (k : Int) (t : Trip) :
    worthIt k t ↔ t.gap ≤ k * t.hours + t.milesVal + t.bagSave := by
  unfold worthIt netCost
  generalize k * t.hours = c
  omega

/-- **Longer flights.** If it is worth it for a flight, it is still worth it for a
longer flight with the same gap, miles and baggage savings (given `k ≥ 0`). -/
theorem worthIt_mono_hours {k : Int} {t t' : Trip} (hk : 0 ≤ k)
    (hg : t'.gap = t.gap) (hv : t'.milesVal = t.milesVal) (hb : t'.bagSave = t.bagSave)
    (hH : t.hours ≤ t'.hours) (h : worthIt k t) : worthIt k t' := by
  unfold worthIt netCost at *
  have hmul : k * t.hours ≤ k * t'.hours := Int.mul_le_mul_of_nonneg_left hH hk
  generalize k * t.hours = a at h hmul
  generalize k * t'.hours = b at hmul ⊢
  omega

/-- **Cheaper gap.** If it is worth it at gap `G`, it is worth it at any smaller gap. -/
theorem worthIt_mono_gap {k : Int} {t t' : Trip}
    (hH : t'.hours = t.hours) (hv : t'.milesVal = t.milesVal) (hb : t'.bagSave = t.bagSave)
    (hG : t'.gap ≤ t.gap) (h : worthIt k t) : worthIt k t' := by
  unfold worthIt netCost at *
  rw [hH]
  generalize k * t.hours = c at h ⊢
  omega

/-- Combine two legs (e.g. outbound + return) into one booking. -/
def Trip.add (a b : Trip) : Trip :=
  ⟨a.gap + b.gap, a.hours + b.hours, a.milesVal + b.milesVal, a.bagSave + b.bagSave⟩

/-- **Legs add up.** If Premium Economy is worth it on each leg, it is worth it on
the whole return. (The converse fails, which is why "PE on the red-eye only"
can beat both all-Economy and all-PE.) -/
theorem worthIt_add {k : Int} {a b : Trip}
    (ha : worthIt k a) (hb : worthIt k b) : worthIt k (a.add b) := by
  unfold worthIt netCost at *
  show (a.gap + b.gap) - (a.milesVal + b.milesVal) - (a.bagSave + b.bagSave)
      ≤ k * (a.hours + b.hours)
  rw [Int.mul_add]
  generalize k * a.hours = x at ha ⊢
  generalize k * b.hours = y at hb ⊢
  omega

/-! ## Worked examples, k = S$50/hour (sale fares, Lite vs PE, ~1.7¢ per mile) -/

-- Tokyo: gap 1260, 14 h, miles worth ~S$56+~S$64 card miles → not worth it
example : ¬ worthIt 50 ⟨1260, 14, 120, 0⟩ := by decide

-- Frankfurt/Zurich: gap 1300, 26 h, miles worth ~S$108+~S$66 card → worth it
example : worthIt 50 ⟨1300, 26, 174, 0⟩ := by decide

-- Auckland: gap 1700, 20 h, miles worth ~S$89+~S$87 card → not worth it
#eval decide (worthIt 50 ⟨1700, 20, 176, 0⟩)  -- false; swap in your own numbers
