# CRUCIX — App Intelligence Brief

**"27 sources. One command. Zero cloud."**

---

## What Is Crucix?

Crucix is a **self-hosted, local intelligence terminal** that aggregates 27 open-source intelligence (OSINT) data feeds into a single unified dashboard. It is designed for researchers, journalists, traders, and analysts who want real-time global situational awareness without cloud subscriptions, paywalls, or data privacy tradeoffs.

The app watches the world continuously — satellite fire detection, flight tracking, conflict events, economic indicators, social sentiment, radiation levels, disease outbreaks — and synthesizes it into a live dashboard with optional Telegram/Discord bot integration and LLM-powered analysis.

**Core Philosophy:**
- Graceful degradation: API keys are optional; 18+ sources work for free
- Privacy-first: all data processed locally, no telemetry
- Minimal dependencies: only Express.js required
- "An intelligence analyst that watches the world while you sleep"

---

## The Idea Behind It

Crucix is built around the insight that powerful intelligence aggregation tools exist for governments and enterprises, but are inaccessible to individuals. By wiring together 27 free/low-cost APIs into a single automated sweep engine, Crucix democratizes access to multi-domain global awareness.

It is opinionated about use cases: cross-correlating geopolitical risk with financial signals (e.g., conflict fires in Ukraine → oil spreads → VIX), tracking humanitarian events, identifying emerging crises before mainstream media coverage.

---

## Frontend

### Tech Stack
- **Vanilla JS + HTML5** — no React/Vue; self-contained single HTML file (102KB)
- **D3.js v7** — 2D flat world map with GeoJSON/TopoJSON rendering
- **Three.js + Globe.gl** — 3D WebGL globe with atmosphere glow and smooth rotation
- **GSAP 3.12** — cinematic boot animations and marker pulse effects
- **Google Fonts** — IBM Plex Mono (terminal feel) + Space Grotesk (headers)

### Visual Identity
- **Cyberpunk/Matrix aesthetic**: black background (#020408), cyan/teal accent colors, monospaced fonts, grid backgrounds, scanline overlays
- **Glassmorphism panels**: frosted glass with backdrop blur, semi-transparent backgrounds
- Designed for 24/7 dark-room monitoring

### Dashboard Layout — 5 Zones

**1. Topbar**
- Logo + current risk regime indicator (color-coded red/amber/green)
- Region filter buttons: World, Americas, Europe, Middle East, Asia Pacific, Africa
- Source integrity badge, performance pills, language selector

**2. Left Rail — Layers Panel**
Nine toggleable marker types:
| Marker | Source | Color |
|--------|--------|-------|
| Air | OpenSky ADS-B | Cyan |
| Thermal | NASA FIRMS | Red |
| Radiation | Safecast + EPA | Gold |
| Maritime | AIS vessel tracking | Purple |
| SDR | KiwiSDR radio | Cyan |
| Health | WHO alerts | Green |
| News | GDELT geolocated | Light blue |
| Space | CelesTrak launches | White |
| Incidents | ACLED conflict | Orange |

Also includes:
- Economy panel: VIX, HY Spread, unemployment, fed funds
- Nuclear watch: live radiation readings at 6 sites

**3. Center — Interactive Map (dominant panel, ~60% width)**

Two modes, toggled by user:
- **3D Globe**: WebGL globe with atmosphere glow, starfield, glowing markers, animated flight corridor arcs between hotspots. Mouse drag rotates; scroll zooms.
- **2D Flat Map**: D3-rendered land/border topology. Click to zoom regions.

Clicking a region button rotates the globe or zooms the flat map to that area. Map popups show lat/lon, intensity, and timestamp on marker click.

**4. Right Rail — OSINT Feed**
- Aggregated Telegram channel posts (17 curated OSINT channels + custom)
- Color-coded urgency: urgent posts (red border), regular (blue)
- Auto-scrolling news ticker merging RSS, GDELT, and Telegram
- Channel name, timestamp, view count, excerpt

**5. Lower Panels (flex grid)**

- **Sweep Delta**: What changed since last cycle — direction arrow (risk-on 📈 / risk-off 📉 / mixed ↔️), total changes, critical changes, signal breakdown
- **Macro Indicators Grid**: VIX, HY Spread, WTI, Brent, NatGas, unemployment, fed funds, 10Y yield, mortgage rate — each with a 5-day sparkline
- **Leverageable Ideas**: LLM-generated trade ideas (LONG/SHORT/HEDGE, ticker, confidence, rationale, risk, horizon)
- **News Ticker**: Scrolling headlines from BBC, NYT, Al Jazeera, DW, France 24, NPR, etc.

---

## Backend

### Tech Stack
- **Node.js 22+ (ESM)** — all `.mjs` files with top-level `await`
- **Express.js 5.1** — HTTP server, SSE streaming, REST API
- **Native `fetch()` API** — no HTTP client libraries; raw fetch with timeout/retry
- **File I/O only** — no database; state stored in JSON files under `runs/`

### API Routes
```
GET  /              → Dashboard HTML (with injected locale data)
GET  /api/data      → Current synthesized intelligence (JSON)
GET  /api/health    → System health, uptime, source count, LLM status
GET  /api/locales   → Available language codes
GET  /events        → SSE stream for live push updates
```

### The Sweep Cycle (every 15 minutes)
1. All 27 sources fire **in parallel** via `Promise.allSettled()` (30s timeout per source)
2. Raw API outputs are **synthesized** into unified dashboard schema
3. **Delta engine** compares current vs. previous sweep for change detection
4. **LLM layer** (if configured) generates 5–8 trade ideas citing specific data points
5. **Alert engine** evaluates delta → sends tiered alerts to Telegram/Discord
6. **SSE broadcast** pushes update to all connected browser sessions instantly

### The 27 Data Sources

**Geopolitical & OSINT (11)**
| Source | Data |
|--------|------|
| GDELT | Global news events in 100+ languages, conflict mapping |
| OpenSky | Real-time ADS-B flight tracking across 6 hotspots |
| NASA FIRMS | Satellite fire/thermal anomaly detection (3h latency) |
| AIS/Maritime | Vessel tracking; detects "dark ships," sanctions evasion |
| Safecast | Citizen radiation monitoring near 6 nuclear sites |
| ACLED | Armed conflict events: battles, explosions, protests |
| ReliefWeb | UN humanitarian crisis tracking |
| WHO | Disease outbreaks and health emergencies |
| OFAC | US Treasury sanctions list (SDN) |
| OpenSanctions | Global sanctions aggregator (30+ source list) |
| ADS-B Exchange | Unfiltered flight tracking (incl. military) |

**Economic & Financial (7)**
| Source | Data |
|--------|------|
| FRED | 22 Fed Reserve series: VIX, CPI, yield curve, M2, fed funds |
| US Treasury | National debt, yields, fiscal data |
| BLS | CPI, unemployment, nonfarm payrolls, PPI |
| EIA | WTI/Brent crude, natural gas, inventories |
| GSCPI | NY Fed Global Supply Chain Pressure Index |
| USAspending | Federal spending + defense contracts |
| UN Comtrade | Strategic commodity trade flows (e.g., China↔US) |

**Weather, Social, Environment, Tech (7)**
| Source | Data |
|--------|------|
| NOAA/NWS | Active US weather alerts |
| EPA RadNet | US government radiation monitoring |
| USPTO Patents | Filings in 7 strategic tech areas |
| Bluesky | Social sentiment on geopolitical/market topics |
| Reddit | Subreddit sentiment (requires OAuth) |
| Telegram | 17 curated OSINT channels (web scraping) |
| KiwiSDR | Global HF radio receiver network (~600 receivers) |

**Space (1)**
| Source | Data |
|--------|------|
| CelesTrak | TLE data: launches, ISS, military constellations, Starlink/OneWeb |

**Live Market (1)**
| Source | Data |
|--------|------|
| Yahoo Finance | Real-time: SPY, QQQ, BTC, Gold, WTI, VIX + 9 more (no key needed) |

### Key Services

**Delta Engine** (`lib/delta/engine.mjs`)
- Compares numeric metrics (VIX, yields, oil) against configurable thresholds
- Compares count metrics (OSINT posts, thermal events, conflict events) against noise thresholds
- Telegram posts deduplicated by semantic hash (normalized text, strips timestamps/numbers)
- Computes overall risk direction from weighted RISK_KEYS
- Severity tiers: moderate → high → critical

**Memory Manager** (`lib/delta/memory.mjs`)
- Hot memory: last 3 sweeps in `runs/memory/hot.json` (atomic writes via `.tmp` → rename)
- Cold storage: older runs archived daily to `runs/memory/cold/YYYY-MM-DD.json`
- Alert cooldown tracking: 0h → 6h → 12h → 24h (repeated signals get longer cooldowns)
- Crash recovery via `.bak` fallback

**LLM Layer** (`lib/llm/`)
Supports 7 providers via unified `LLMProvider` interface (raw `fetch()`, no SDKs):
- Anthropic Claude, OpenAI GPT, Google Gemini, OpenRouter, OpenAI Codex, MiniMax, Mistral AI
- Used for: trade idea generation, alert tier classification with confidence scoring
- Falls back to rule-based alert engine if LLM unavailable

**Telegram Bot** (`lib/alerts/telegram.mjs`)
- Two-way interactive: `/status`, `/sweep`, `/brief`, `/portfolio`, `/alerts`, `/mute`, `/unmute`
- Polls for commands every 5 seconds
- Multi-tier alerts: FLASH 🔴, PRIORITY 🟡, ROUTINE 🔵 with per-tier cooldowns
- Semantic dedup prevents duplicate alerts for same event

**Discord Bot** (`lib/alerts/discord.mjs`)
- Mirrors Telegram: slash commands, rich embeds with color-coded sidebars
- Optional dependency (dynamic import of `discord.js`); falls back to webhook-only mode
- Guild-specific slash command registration for instant availability

---

## UX — Key User Flows

### Startup & First Sweep
1. `npm run dev` → browser auto-opens
2. Animated boot sequence with live diagnostic output (e.g., "GDELT OK", "FIRMS timeout")
3. First sweep completes (~30–60s); dashboard populates via SSE
4. Persists to `runs/latest.json` for instant reload on next start

### Real-Time Monitoring
- Dashboard silently updates every 15 minutes via SSE (no page refresh)
- Sweep Delta panel shows direction + changes
- If Telegram/Discord configured: bot sends tiered alert if threshold crossed
- User can `/mute` to silence alerts for 1–6 hours

### Geopolitical Drilling
- Click region button → globe rotates (3D) or map zooms (2D) to that area
- All 9 marker types filter to that region
- Air hotspots, thermal events, OSINT posts scoped to selection

### Trade Idea Discovery
- LLM generates 5–8 ideas per sweep from delta + macro context
- Each idea: ticker, type (LONG/SHORT/HEDGE), confidence, rationale with cited data points, risk, time horizon
- Ideas deduplicated across sweeps unless conditions materially change

### Bot Interaction (Telegram/Discord)
- `/brief` → risk direction, VIX, oil, HY spread, top OSINT posts, top 3 ideas
- `/sweep` → triggers manual sweep; bot responds with status
- `/mute 2h` → silences alerts until (now + 2h)
- `/portfolio` → portfolio-aware analysis (if configured)

---

## Configuration

**`.env`** — API keys, refresh interval (default 15 min), LLM provider + key, Telegram/Discord bot tokens, custom Telegram channels

**`crucix.config.mjs`** — Typed config with env var overrides; delta threshold overrides per metric

**`package.json` scripts:**
```
npm run dev          # Start with trace warnings
npm run sweep        # One-shot briefing to stdout
npm run inject       # Test synthesis pipeline
npm run diag         # Diagnose source health
npm run fresh-start  # Clean runs/ + restart
```

---

## Architecture at a Glance

```
server.mjs
  └── /events (SSE) ──────────────────────────────→ browser dashboard
  └── /api/data ──────────────────────────────────→ synthesized JSON
  └── sweep loop (every 15min)
        └── apis/briefing.mjs (27 sources in parallel)
              └── apis/sources/*.mjs (each source isolated)
        └── dashboard/inject.mjs (synthesize raw → dashboard schema)
        └── lib/delta/engine.mjs (compute changes)
        └── lib/llm/ (generate ideas + evaluate alerts)
        └── lib/alerts/ (Telegram bot + Discord bot)
        └── lib/delta/memory.mjs (persist hot/cold + cooldowns)

dashboard/
  └── public/jarvis.html (102KB self-contained SPA)
        └── D3.js (2D flat map)
        └── Globe.gl + Three.js (3D globe)
        └── GSAP (animations)
        └── SSE listener (auto-updates from /events)

runs/
  └── latest.json (last synthesized sweep)
  └── memory/hot.json (last 3 sweeps for delta)
  └── memory/cold/YYYY-MM-DD.json (archive)
```

---

## Key Technical Decisions

| Decision | Rationale |
|----------|-----------|
| No framework (vanilla JS) | Zero build step; self-contained HTML; easy to fork/mod |
| No database (JSON files) | Minimal ops; local-first; crash-safe with atomic writes |
| `Promise.allSettled()` for sources | Individual source failures don't cascade |
| SSE over WebSockets | Simpler server-side; one-directional push is sufficient |
| Semantic hash dedup | Prevents alert fatigue from repeated OSINT posts |
| 7 LLM providers supported | No vendor lock-in; works with whatever key user has |
| Raw `fetch()` not SDK | Single dependency (Express); avoids SDK version drift |

---

## Summary

Crucix is a **production-ready, local-first OSINT terminal** that requires no cloud infrastructure, no database, and minimal API keys. Its value proposition is the breadth of signal aggregation (27 sources across geopolitical, economic, environmental, and social domains), the quality of the synthesis pipeline (delta engine, LLM analysis, multi-tier alerting), and the immediacy of the UX (cinematic 3D globe, live SSE updates, two-way Telegram/Discord bots). It is opinionated, self-contained, and designed for serious analysts who want a private intelligence feed running on their own hardware.
