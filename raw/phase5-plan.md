# Phase 5 — AI Advisor Plan

**Date:** 2026-05-13
**Gate:** Ask "why is my margin thin?" mid-simulation and get a useful answer.

## Architecture

Browser → POST localhost:3001/api/chat → Hono proxy → Anthropic API (streaming) → browser

Key rule: ANTHROPIC_API_KEY never reaches the browser. Lives only in packages/backend/.env or process env.

## Model choice
claude-haiku-4-5-20251001 — fast enough for in-game chat, good Thai market knowledge.

## Prompt caching strategy
Split system prompt into:
1. Static domain knowledge (> 2048 tokens = cacheable for Haiku 4.5) — cached with cache_control: ephemeral
2. Dynamic sim state (changes per request) — not cached

Static part includes: role, Thai buffet pricing tiers, cost benchmarks, margin thresholds, answer format rules.
Dynamic part: live SimSnapshot data (revenue, margin, queue, food lanes, config).

## Streaming
Hono stream() helper + Anthropic messages.stream() → chunked text/plain → frontend ReadableStream reader.

## Files
- packages/backend/package.json
- packages/backend/server.ts (~60 lines)
- packages/ui/src/panel/AdvisorPanel.tsx
- App.tsx: add 🤖 Advisor tab
