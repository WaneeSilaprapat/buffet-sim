# Phase 5 — Complete

**Date:** 2026-05-13  
**Status:** DONE. Gate passed (backend health endpoint verified, typecheck clean, 82 tests green).

## What was built

| File | Purpose |
|------|---------|
| `packages/backend/package.json` | hono, @hono/node-server, @anthropic-ai/sdk |
| `packages/backend/server.ts` | Hono proxy: POST /api/chat + GET /health + CORS |
| `packages/ui/src/panel/AdvisorPanel.tsx` | Streaming chat UI with quick questions |
| `packages/ui/src/App.tsx` | Added 🤖 Advisor tab |

## Backend architecture

- POST /api/chat: accepts { simState: SimSnapshot, question: string, config: SimConfig }
- Returns chunked text/plain stream (Hono stream() + Anthropic messages.stream())
- System prompt split: static domain knowledge (cached) + dynamic live state (not cached)
- Model: claude-haiku-4-5-20251001 (fast for in-game use)
- CORS: localhost:5173 and :5174
- GET /health: {"status":"ok","model":"..."} — used to detect if backend is running

## Prompt caching

Static system prompt includes:
- Role description
- Thai buffet pricing tiers (฿199–฿3000)
- Food cost benchmarks (28–35% target, >45% danger)
- Margin categories + break-even formula
- Common problems and their causes
- Strict response format rules (3-5 sentences, one recommendation, quantified impact)

Dynamic context includes:
- Live: revenue, costs, margin%, gross profit
- Live: customers served, queue length (now + peak), satisfaction, lost customers
- Live: break-even status (above/below by N)
- Live: food lane status (% stock, OK/LOW⚠/EMPTY🔴)
- Config: ticket price, food cost %, monthly fixed costs, upsell settings

## AdvisorPanel UX

- Streaming word-by-word display with cursor animation
- 6 quick question buttons (common queries)
- Tick number shown on each question (shows which sim state was sent)
- Graceful error: shows "run pnpm backend" message when backend is offline
- Auto-scroll to latest message
- Disabled when sim hasn't started yet

## To run Phase 5

Terminal 1:
```bash
echo 'ANTHROPIC_API_KEY=sk-ant-...' > .env
pnpm --filter @buffet/backend dev
```

Terminal 2:
```bash
pnpm --filter @buffet/ui dev
```

Open http://localhost:5173 → click 🤖 Advisor tab → ask a question.

## Gotchas learned

- tsx is not in PATH when called from Bash tool (not in node/.bin), but is in pnpm workspace node_modules — use pnpm run or pnpm exec
- Hono stream() needs `await s.write(text)` — sync writes are silently dropped
- Anthropic SDK `system` as array (for cache_control) needs `as Anthropic.TextBlockParam[]` cast due to strict typing
- Backend needs to be running BEFORE opening the advisor tab — the panel handles the "offline" case gracefully
- `ANTHROPIC_API_KEY` must be in process.env at server start time — the Anthropic() client reads it at construction
