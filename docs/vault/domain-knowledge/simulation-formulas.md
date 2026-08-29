# Simulation Formulas

> **Agents: use these exact formulas. Never approximate or invent variants.**

---

## Financial Model (3-Bucket P&L)

```
Revenue = (ticketPrice × customersServed)
        + (upsellProb × upsellValue × customersServed)

Fixed   = (rent + baseStaff + insurance) / ticksPerDay    [per tick]

Variable = customersServed
         × (foodCostPerCustomer + wasteCostPerCustomer)   [per departing customer]

SemiVar = (utilitiesBase / ticksPerDay)                   [per tick]
        + (customersServed × utilitiesPerCustomer)        [per departing customer]
        + overtime (if customersServed > overtimeThreshold)

TotalCost = Fixed_accumulated + Variable + SemiVar
GrossProfit = Revenue - TotalCost
Margin%   = (GrossProfit / Revenue) × 100    [round to 1 decimal]
```

### Break-Even Formula
```
BreakEvenCustomers = (Fixed_accumulated + utilitiesBase) / (ticketPrice - variableCostPerCustomer)

variableCostPerCustomer = foodCostPerCustomer + wasteCostPerCustomer + utilitiesPerCustomer

If variableCostPerCustomer ≥ ticketPrice → NO break-even exists (business model broken)
```

---

## Statistical Distributions

### Poisson (Arrivals)
```
λ_effective = arrivalLambda × peakMultiplier(hour)
arrivals_per_tick = Poisson(λ_effective)

Expected: mean = λ, variance = λ
Tolerance: mean within ±5% of λ over 10,000 samples
```

### LogNormal (Dwell Time)
```
dwellTime = LogNormal(μ = log(median), σ = dwellTimeVariance)
median = avgDwellTimeTicks

Properties:
  mean = exp(μ + σ²/2)      → always > median (right-skewed)
  mode = exp(μ - σ²)        → always < median
  All values > 0

Min dwell time enforced: max(5, sampled_value) ticks
```

### Pareto (Spend Multiplier)
```
spendMultiplier = Pareto(α=1.5, xMin=1.0)
= xMin / U^(1/α)  where U ~ Uniform(0,1)

Properties:
  min = 1.0 (all customers spend at least ticket price)
  mean = α × xMin / (α - 1) = 3.0 (for α=1.5)
  Heavy tail: rare customers spend up to 3.0× (cap enforced)

Cap: min(pareto_sample, 3.0)
```

### Box-Muller Normal (underlying for LogNormal)
```
z0 = sqrt(-2 × log(U1)) × cos(2π × U2)
z1 = sqrt(-2 × log(U1)) × sin(2π × U2)
where U1, U2 ~ Uniform(0,1) from createPRNG(seed)
```

### Weighted Choice
```
Select item i with probability weights[i] / sum(weights)
Implementation: cumulative sum + binary search on uniform draw
```

---

## Peak Hour Multiplier

```
hour = 10 + floor((tick % ticksPerDay) / ticksPerDay × 12)
       [10:00–22:00 operating hours, 720 ticks = 12 hours]

multiplier:
  hour in {12, 13}         → peakHourMultiplier       (lunch peak)
  hour in {19, 20}         → peakHourMultiplier       (dinner peak)
  hour in {11, 14, 18, 21} → 1 + (peakHourMultiplier - 1) × 0.5  (shoulder)
  all other hours          → 1.0                      (baseline)
```

---

## Customer Satisfaction Model

```
Starting satisfaction: Uniform(70, 90) at spawn

Changes:
  Each tick in queue:        satisfaction -= satisfactionDecayPerQueueTick
  Each food lane visit:      satisfaction += satisfactionGainPerFoodVisit (max 100)
  Each empty lane visit:     satisfaction -= satisfactionLossOnEmptyLane

Thresholds:
  satisfaction < 30 → customer transitions to 'leaving' state
  satisfaction > 80 → candidate for loyalty tier upgrade
```

---

## Loyalty Tier Calculation

```
getLoyaltyTier(visitCount):
  visitCount >= 10 → 'vip'
  visitCount >= 5  → 'gold'
  visitCount >= 3  → 'silver'
  otherwise        → 'bronze'

Spend multiplier per tier:
  bronze: 1.0×
  silver: 1.1×
  gold:   1.2×
  vip:    1.4×

Revenue per customer = ticketPrice × spendMultiplier × loyaltyMultiplier + upsell
```

---

## PRNG (Mulberry32)

```typescript
function createPRNG(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

Properties:
- Period: 2^32
- Output range: [0, 1)
- NEVER use `Math.random()` anywhere in the codebase
