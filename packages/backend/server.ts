import { Hono } from "hono";
import { cors } from "hono/cors";
import { stream } from "hono/streaming";
import { serve } from "@hono/node-server";
import Anthropic from "@anthropic-ai/sdk";
import type { SimSnapshot, SimConfig } from "@buffet/shared";

// Load the repo-root .env into process.env if a real env wasn't already
// injected (e.g. local `pnpm backend`). No-op when the file is absent —
// production injects ANTHROPIC_API_KEY directly.
if (!process.env["ANTHROPIC_API_KEY"]) {
  try {
    process.loadEnvFile(new URL("../../.env", import.meta.url));
  } catch {
    // No .env file — rely on the ambient environment.
  }
}

const app = new Hono();
const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

// ─── Static domain knowledge (cached after first request) ────────────────────
// Split from dynamic state so the stable knowledge base stays in the cache.
// Must exceed 2048 tokens for Haiku 4.5 cache eligibility.
const STATIC_SYSTEM = `You are an experienced Thai buffet restaurant operations consultant. You have 20 years of experience running profitable buffets in Bangkok, Chiang Mai, and Pattaya. You speak concisely, give one key recommendation, and always quantify the expected impact.

## Thai Buffet Market Context

### Pricing tiers (THB/person)
- Budget: ฿199–299 (MK, Bar-B-Q Plaza style) — high volume, thin margin
- Mid-range: ฿399–599 (Shabushi, Sukishi style) — 28–35% food cost target
- Premium: ฿799–1,299 (hotel buffets, Japanese premium) — 25–32% food cost
- Luxury: ฿1,500–3,000 (Sunday brunch, wagyu specialist) — 20–28% food cost

### Food cost benchmarks
- Industry standard: 28–35% of ticket price
- Thai buffet average: 30–40% (fresh seafood pushes this up)
- Profitable target: below 35%
- Warning zone: 35–45%
- Danger zone: above 45% (investigate immediately)

### Staff and overhead benchmarks (Bangkok)
- Labor: 25–35% of revenue
- Rent (CBD): ฿150–300/sqm/month
- Rent (suburban): ฿80–150/sqm/month
- Target total cost ratio: below 65% of revenue for a healthy business

### Margin categories
- Excellent: > 30% gross margin
- Good: 15–30%
- Tight: 0–15% (needs intervention)
- Loss: negative (urgent action required)

### Queue management
- Green: < 5 customers waiting
- Amber: 5–10 customers (may lose some)
- Red: > 10 customers (satisfaction drops fast, losing customers)
- Every tick in queue costs satisfaction; lost customers = lost revenue forever

### Food lane management
- Full (> 40% stock): no impact on satisfaction
- Low (10–40%): customers may find empty spots, some satisfaction loss
- Empty (< 10%): -5 satisfaction per visit, customers get frustrated
- Restock rate should exceed consumption rate during peak hours

### Customer loyalty and spend multipliers
- Bronze (0–2 visits): 1.0× spend, 10% return probability
- Silver (3–4 visits): 1.1× spend, 30% return
- Gold (5–9 visits): 1.2× spend, 60% return
- VIP (10+ visits): 1.4× spend, 85% return
- Building loyalty is worth more than upselling to strangers

### Upsell strategy
- Effective upsell rate: 15–30%
- Upsell value: ฿80–500 depending on tier (drinks packages, premium add-ons)
- Luxury tier: upsell probability 35%+ is achievable and profitable

### Break-even formula
Break-even customers = (Fixed costs + Utilities base) / (Ticket price − Variable cost per customer)
If variable cost per customer ≥ ticket price → business model is broken, no break-even exists.

### Common problems and their causes
1. Low margin → food cost too high, OR fixed costs too high, OR ticket price too low
2. High queue → maxSeats too low, OR arrival rate too high, OR dwell time too long
3. Low satisfaction → empty food lanes, OR long queue, OR slow restock
4. High customer loss → satisfaction falling below 30 due to queue or empty lanes
5. Revenue stagnation → too few customers OR low upsell rate OR low loyalty tier

### Response format rules
- Answer in 3–5 sentences maximum
- Lead with the diagnosis (what is causing the problem)
- Follow with ONE specific lever to pull (a number to change)
- End with the expected impact (quantified if possible)
- Use THB for all monetary values
- Reference the live metrics you were given
- Never recommend multiple simultaneous changes — pick the biggest lever
- Be direct. No preamble. No "great question!" fluff.`;

// ─── Dynamic context builder ──────────────────────────────────────────────────
function buildContext(snap: SimSnapshot, config: SimConfig): string {
  const fin = snap.financial;
  const stats = snap.stats;
  const foodCostPct =
    config.ticketPrice > 0
      ? Math.round((config.foodCostPerCustomer / config.ticketPrice) * 100)
      : 0;
  const monthlyFixed = Math.round(
    (config.rent + config.baseStaff + config.insurance) * 30
  );
  const progress = Math.round((snap.tick / config.ticksPerDay) * 100);

  const laneStatus = snap.foodLanes
    .map((l) => {
      const pct =
        l.maxCapacity > 0
          ? Math.round((l.stock / l.maxCapacity) * 100)
          : 0;
      const flag = pct > 40 ? "OK" : pct > 10 ? "LOW⚠" : "EMPTY🔴";
      return `${l.name}:${pct}%[${flag}]`;
    })
    .join(" | ");

  return `LIVE STATE — Tick ${snap.tick}/${config.ticksPerDay} (${progress}% of day):
Revenue: ฿${fin.revenue.toLocaleString()} | Costs: ฿${fin.totalCosts.toLocaleString()} | Gross profit: ฿${fin.grossProfit.toLocaleString()} | Margin: ${fin.marginPct.toFixed(1)}% (${fin.grossProfit >= 0 ? "PROFIT" : "LOSS"})
Fixed: ฿${fin.fixedCosts.toFixed(0)} | Variable: ฿${fin.variableCosts.toFixed(0)} | Semi-variable: ฿${fin.semiVariableCosts.toFixed(0)}
Customers served: ${fin.customersServed} | Queue now: ${stats.currentQueueLength} (peak: ${stats.peakQueueLength}) | Satisfaction: ${stats.avgSatisfaction.toFixed(1)}/100 | Lost: ${stats.totalCustomersLost}
Break-even: ${fin.breakEvenCustomers} customers — currently ${fin.customersServed >= fin.breakEvenCustomers ? `ABOVE by ${fin.customersServed - fin.breakEvenCustomers}` : `BELOW by ${fin.breakEvenCustomers - fin.customersServed}`}

FOOD LANES: ${laneStatus}

CONFIG: Ticket ฿${config.ticketPrice} | Food cost ${foodCostPct}% (฿${config.foodCostPerCustomer.toFixed(0)}/person) | Target ${config.customersPerDay} customers/day
Monthly fixed: ฿${monthlyFixed.toLocaleString()} (rent+staff+insurance) | Upsell: ${Math.round(config.upsellProb * 100)}% × ฿${config.upsellValue}`;
}

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use(
  "*",
  cors({
    origin: (origin) => (origin?.startsWith("http://localhost") ? origin : null),
    allowHeaders: ["Content-Type"],
    allowMethods: ["POST", "GET", "OPTIONS"],
  })
);

app.get("/health", (c) => c.json({ status: "ok", model: "claude-haiku-4-5-20251001" }));

app.post("/api/chat", async (c) => {
  const { simState, question, config } = await c.req.json<{
    simState: SimSnapshot;
    question: string;
    config: SimConfig;
  }>();

  return stream(c, async (s) => {
    try {
      const response = client.messages.stream({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 400,
        system: [
          // Static knowledge block — cached after first request (> 2048 tokens)
          {
            type: "text",
            text: STATIC_SYSTEM,
            cache_control: { type: "ephemeral" },
          },
          // Dynamic sim state — changes every request, not cached
          {
            type: "text",
            text: buildContext(simState, config),
          },
        ] as Anthropic.TextBlockParam[],
        messages: [{ role: "user", content: question }],
      });

      for await (const event of response) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          await s.write(event.delta.text);
        }
      }
    } catch (err) {
      const msg =
        err instanceof Anthropic.APIError
          ? `API error ${err.status}: ${err.message}`
          : "Advisor unavailable";
      await s.write(`[${msg}]`);
    }
  });
});

const PORT = 3001;
serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`[advisor backend] http://localhost:${PORT}`);
  if (!process.env["ANTHROPIC_API_KEY"]) {
    console.warn("  ⚠ ANTHROPIC_API_KEY not set — /api/chat will fail");
  }
});
