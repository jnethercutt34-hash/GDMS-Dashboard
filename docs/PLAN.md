# ORBIT — Full Implementation Plan

## Context

Built for General Dynamics Mission Systems (GDMS) Space Division, which serves NASA, SDA, USSF, NRO, NSA, and DARPA. Local intelligence dashboard for the engineering team to track the space defense market — contract awards, procurement opportunities, launch activity, AI/tech trends, and space weather.

**Start local, scale to small team (5–20) if successful.**

---

## What We're Building

A fork of Crucix (`C:\AI-Tools\Crucix`), renamed **ORBIT**, running in `C:\AI-Tools\Space-Dashboard\`. The backend architecture (sweep engine, delta engine, memory manager, LLM layer, alert bots) is copied wholesale from Crucix. The data sources and frontend dashboard are rebuilt from scratch for space/defense intelligence.

---

## Implementation Order

| Phase | Work | Verification |
|-------|------|-------------|
| 1 | Scaffold: package.json, orbit.config.mjs, copy lib/ wholesale, copy utils/ | `npm install` passes; `node server.mjs` starts without crash |
| 2 | `usaspending.mjs` + `satellites.mjs` (both adapted from Crucix) | `node apis/sources/usaspending.mjs` returns JSON; `node apis/sources/satellites.mjs` returns JSON |
| 3 | `stocks.mjs` + `radiation.mjs` + `space-weather.mjs` | All return JSON independently; NOAA endpoints verified |
| 4 | `gdelt-space.mjs` + `patents.mjs` (closest to Crucix originals) | Verify GDELT query returns space/defense results |
| 5 | `space-news.mjs` (RSS) + `launches.mjs` (rate-limit cache) | All 8 RSS feeds tested; launch cache verified not to exceed 15 req/hr |
| 6 | `sam-gov.mjs` (register account Day 1, key available by now) | Full 10-source sweep: `node apis/briefing.mjs` |
| 7 | `lib/delta/engine.mjs` adaptation + `dashboard/inject.mjs` | `node dashboard/inject.mjs` produces correct dashboard schema |
| 8 | `lib/llm/digest.mjs` | Test directly: calls LLM, returns structured text |
| 9 | `server.mjs` adaptation | Browser auto-opens, SSE working, `/api/data` returns full schema |
| 10–12 | `orbit.html` dashboard | All panels render with live data; globe shows satellite layers |
| 13 | Diagnostic tool (`diag.mjs`), bot commands update, polish | `npm run diag` shows all 14 sources green |

---

## Architecture

### What copies wholesale from Crucix (zero modification except rename)
- `lib/delta/memory.mjs` — hot/cold JSON persistence, alert cooldowns
- `lib/llm/` — all provider files (Anthropic, OpenAI, Gemini, Codex, OpenRouter, MiniMax, Mistral)
- `lib/alerts/telegram.mjs` + `discord.mjs` — multi-tier FLASH/PRIORITY/ROUTINE alerting
- `apis/utils/env.mjs` + `fetch.mjs` — env loading and fetch with timeout

### What adapts from Crucix (targeted changes only)
- `lib/delta/engine.mjs` — replace 11 numeric + 9 count metrics with space-relevant equivalents
- `server.mjs` — rename identifiers, swap LLM ideas→digest, update bot `/brief` command, point to `orbit.html`

### What's new
- `lib/llm/digest.mjs` — Space Intelligence Digest generator (replaces trade ideas)
- `dashboard/inject.mjs` — `synthesize()` for space schema
- `dashboard/public/orbit.html` — new self-contained SPA (~1,800 lines)

---

## Verification (End-to-End Test)

1. `npm install` — clean install, only Express required
2. `node apis/sources/satellites.mjs` — returns CelesTrak JSON with military/GPS counts
3. `node apis/sources/space-weather.mjs` — returns NOAA Kp index + alerts
4. `node apis/briefing.mjs` — all 14 sources fire; 8+ should succeed without SAM.gov key
5. `node dashboard/inject.mjs` — consumes `runs/latest.json`, outputs synthesized schema
6. `npm run dev` — server starts on :3118, browser opens, boot sequence plays
7. Wait for first sweep (~60s) — dashboard populates with launches, contracts, news, satellite data
8. Verify SSE: open browser DevTools → Network → `events` stream shows heartbeats every 15 min
9. Verify delta: after second sweep, `/api/data` response includes non-null `delta` object
10. Configure `LLM_API_KEY` in `.env`, restart — verify `digest.text` appears in dashboard

---

## Key Risks

| Risk | Mitigation |
|------|-----------|
| SAM.gov API key takes 24–48h to activate | Register account on Day 1; `usaspending.mjs` provides contract data in the meantime |
| Launch Library 2 free tier: 15 req/hr | Module-scope 14-min cache in `launches.mjs` — only hits network once per sweep cycle |
| DARPA / SpaceForce.mil RSS URLs historically unstable | Per-feed `Promise.allSettled()` catch; log dead feeds; scrape HTML as fallback |
| `estimateSatPosition()` is approximate, not SGP4 | Label clearly as "estimated" in UI; SGP4 is a future enhancement |
| LLM digest quality degrades if key sources are down | Inject `meta.sourcesFailed` into LLM context: "Note: SAM.gov unavailable this sweep" |

---

## Critical Source Files from Crucix

| File | What to reuse |
|------|--------------|
| `C:\AI-Tools\Crucix\apis\briefing.mjs` | `runSource()` function (copy verbatim); sweep orchestration pattern |
| `C:\AI-Tools\Crucix\dashboard\inject.mjs` | `fetchRSS()` (copy for space-news.mjs); `estimateSatPosition()` (copy for globe) |
| `C:\AI-Tools\Crucix\lib\delta\engine.mjs` | `computeDelta()` structure; `_buildSignal()` helpers — keep all, replace only metric arrays |
| `C:\AI-Tools\Crucix\apis\sources\space.mjs` | Direct base for `satellites.mjs` |
| `C:\AI-Tools\Crucix\apis\sources\usaspending.mjs` | Direct base for `usaspending.mjs` |
| `C:\AI-Tools\Crucix\apis\sources\patents.mjs` | Direct base for `patents.mjs` |
| `C:\AI-Tools\Crucix\apis\sources\safecast.mjs` + `epa.mjs` | Merge into `radiation.mjs` |
| `C:\AI-Tools\Crucix\server.mjs` | Template for ORBIT server; replace LLM ideas block with digest |
| `C:\AI-Tools\Crucix\dashboard\public\jarvis.html` | Globe.gl setup code, boot sequence animation, SSE listener pattern |

---

## Skills Integration

| When | Skill | Purpose |
|------|-------|---------|
| Before building | `/plan-eng-review` | Lock in architecture decisions — SSE design, data pipeline, rate-limit caching strategy |
| After server is running | `/browse` | Test the live dashboard — SSE updates, panels, domain filter chips, globe layers, countdown timers |
| After dashboard is complete | `/qa` | Systematic bug hunt: console errors, SSE reconnection, panel state on failed sources, responsive layout |
| Before any team-share | `/review` | Pre-ship code review: fetch safety, race conditions, XSS risks in news rendering, delta engine enum handlers |
| When ready to share | `/ship` | Automates full release: tests → review → version bump → changelog → PR |

---

## Future Enhancements (Post v1.0)

1. **SGP4 propagator** — replace approximate `estimateSatPosition()` with accurate TLE propagation
2. **Congressional budget feed** — FDsys.gov NDAA markup data
3. **Team auth** — nginx + HTTP Basic Auth for team sharing; later JWT middleware
4. **Historical trends** — `/api/history` endpoint reading from `runs/memory/cold/*.json`
5. **SBIR/STTR tracking** — sbir.gov API for early-stage contract signals
