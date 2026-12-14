import Rational

def routes : List (String × Rat × Rat) :=
  [("tokyo", 3300, 7), ("osaka", 3000, 13/2), ("seoul", 2880, 13/2), ("melbourne", 3750, 15/2),
   ("sydney", 3900, 8), ("perth", 2430, 5), ("auckland", 5250, 10), ("europe", 6350, 13),
   ("la", 8770, 31/2), ("sf", 8450, 16), ("newyork", 9530, 37/2)]
def economyFares : List (String × Rat) := [("lite", 1/2), ("value", 1/2), ("standard", 3/4), ("flexi", 1)]
def premiumFares : List (String × Rat) := [("lite", 1), ("standard", 1), ("flexi", 5/4)]
def q (r : Rat) : String := s!"\"{r.num}/{r.den}\""

def main : IO Unit := do
  for (route, miles, hours) in routes do
    for (et, ee) in economyFares do
      for (pt, pe) in premiumFares do
        for legs in [1, 2] do
          for i in List.range 66 do
            for (k, baggage) in [((50 : Rat), (0 : Rat)), (80, 60)] do
              let eco : Rat := 900
              let prem : Rat := eco - 200 + 50 * i
              let x : Quote := ⟨eco, prem, ee, pe, miles, hours, legs, k, 17/1000, 3, baggage⟩
              IO.println s!"\{\"route\":\"{route}\",\"economyType\":\"{et}\",\"premiumType\":\"{pt}\",\"legs\":{legs},\"economyFare\":{q eco},\"premiumFare\":{q prem},\"k\":{q k},\"baggage\":{q baggage},\"verdict\":\"{if decide x.premiumWins then "premium" else "economy"}\",\"breakEvenGap\":{q x.breakEvenGap},\"netCost\":{q x.netCost}}"
