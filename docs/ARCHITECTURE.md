# ORBIT — Architecture Reference

## Data Flow

```
[14 Sources in Parallel — apis/sources/]
              ↓
[fullBriefing() → apis/briefing.mjs → raw JSON]
              ↓
      runs/latest.json
              ↓
[synthesize() → dashboard/inject.mjs → dashboard schema]
              ↓
[computeDelta(current, previous) — lib/delta/engine.mjs]
              ↓
[Space Intelligence Digest — lib/llm/digest.mjs]  (optional, if LLM key set)
              ↓
[Alert Evaluation: LLM → Rules Fallback — lib/alerts/]
              ↓
[Telegram + Discord Multi-Tier Alerts]
              ↓
[SSE Broadcast → browser dashboard (orbit.html)]
              ↓
[Memory.addRun() → runs/memory/hot.json → cold archive]
```

---

## File Structure

```
C:\AI-Tools\Space-Dashboard\
├── server.mjs                    # Main entry — sweep cycle + Express + SSE + bot commands
├── orbit.config.mjs              # Port, LLM, Telegram, Discord, delta thresholds
├── package.json                  # name: orbit, version: 1.0.0, Express 5
├── .env.example                  # Template for API keys
├── diag.mjs                      # Diagnostic tool — health check all 14 sources
│
├── apis/
│   ├── briefing.mjs              # Orchestrates all 14 sources; exports fullBriefing() + runSource()
│   └── sources/
│       ├── sam-gov.mjs           # SAM.gov Opportunities API (requires key)
│       ├── usaspending.mjs       # USASpending federal contracts (no auth)
│       ├── launches.mjs          # Launch Library 2 (rate-limited, module cache)
│       ├── satellites.mjs        # CelesTrak TLE data (no auth)
│       ├── spacetrack.mjs        # Space-Track.org USSF catalog (requires account)
│       ├── patents.mjs           # USPTO PatentsView (no auth)
│       ├── stocks.mjs            # Yahoo Finance (no auth)
│       ├── space-news.mjs        # 8 RSS feeds aggregated
│       ├── dod-contracts.mjs     # defense.gov daily contract page (scrape)
│       ├── congress.mjs          # Congress.gov API (requires key)
│       ├── arxiv.mjs             # arXiv Atom API (no auth)
│       ├── gdelt-space.mjs       # GDELT global news events (no auth)
│       ├── space-weather.mjs     # NOAA SWPC (no auth)
│       └── radiation.mjs         # EPA RadNet + Safecast (no auth)
│
├── dashboard/
│   ├── inject.mjs                # synthesize() — transforms raw JSON to dashboard schema
│   └── public/
│       └── orbit.html            # Self-contained SPA (~1,800 lines)
│
├── lib/
│   ├── delta/
│   │   ├── engine.mjs            # computeDelta() — space metric definitions
│   │   ├── memory.mjs            # MemoryManager — hot/cold JSON persistence (COPY from Crucix)
│   │   └── index.mjs             # Re-exports (COPY from Crucix)
│   ├── llm/
│   │   ├── index.mjs             # createLLMProvider() factory (COPY from Crucix)
│   │   ├── anthropic.mjs         # (COPY from Crucix)
│   │   ├── openai.mjs            # (COPY from Crucix)
│   │   ├── gemini.mjs            # (COPY from Crucix)
│   │   ├── openrouter.mjs        # (COPY from Crucix)
│   │   ├── codex.mjs             # (COPY from Crucix)
│   │   ├── minimax.mjs           # (COPY from Crucix)
│   │   ├── mistral.mjs           # (COPY from Crucix)
│   │   └── digest.mjs            # NEW — Space Intelligence Digest (replaces ideas.mjs)
│   └── alerts/
│       ├── telegram.mjs          # Multi-tier FLASH/PRIORITY/ROUTINE (COPY from Crucix)
│       └── discord.mjs           # Discord mirror of Telegram alerts (COPY from Crucix)
│
├── apis/utils/
│   ├── env.mjs                   # .env loader (COPY from Crucix, minor rename)
│   └── fetch.mjs                 # safeFetch + date helpers (COPY from Crucix)
│
├── runs/                         # Auto-created at startup
│   ├── latest.json               # Most recent raw briefing output
│   └── memory/
│       ├── hot.json              # Last 3 runs (delta-tracked)
│       └── cold/                 # Archived runs by date
│
└── docs/
    ├── PLAN.md                   # Full implementation plan
    ├── SOURCES.md                # Source-by-source API reference
    ├── DASHBOARD.md              # Dashboard layout + schema
    └── ARCHITECTURE.md           # This file
```

---

## What's Copied vs Adapted vs New

### Copied Wholesale (zero changes except User-Agent rename)
| From Crucix | To ORBIT |
|-------------|----------|
| `lib/delta/memory.mjs` | `lib/delta/memory.mjs` |
| `lib/delta/index.mjs` | `lib/delta/index.mjs` |
| `lib/llm/index.mjs` | `lib/llm/index.mjs` |
| `lib/llm/anthropic.mjs` | `lib/llm/anthropic.mjs` |
| `lib/llm/openai.mjs` | `lib/llm/openai.mjs` |
| `lib/llm/gemini.mjs` | `lib/llm/gemini.mjs` |
| `lib/llm/openrouter.mjs` | `lib/llm/openrouter.mjs` |
| `lib/llm/codex.mjs` | `lib/llm/codex.mjs` |
| `lib/llm/minimax.mjs` | `lib/llm/minimax.mjs` |
| `lib/llm/mistral.mjs` | `lib/llm/mistral.mjs` |
| `lib/alerts/telegram.mjs` | `lib/alerts/telegram.mjs` |
| `lib/alerts/discord.mjs` | `lib/alerts/discord.mjs` |
| `apis/utils/env.mjs` | `apis/utils/env.mjs` |
| `apis/utils/fetch.mjs` | `apis/utils/fetch.mjs` |

### Adapted (targeted changes)

| From Crucix | To ORBIT | Changes |
|-------------|----------|---------|
| `apis/sources/usaspending.mjs` | `apis/sources/usaspending.mjs` | Space keywords, NASA/USSF/DARPA/NRO agency filters |
| `apis/sources/space.mjs` | `apis/sources/satellites.mjs` | Add AEHF/WGS/SBIRS groups |
| `apis/sources/patents.mjs` | `apis/sources/patents.mjs` | Swap domains for space/defense/AI |
| `apis/sources/yfinance.mjs` | `apis/sources/stocks.mjs` | GD/LMT/NOC/RKLB/KTOS/ITA symbols |
| `apis/sources/safecast.mjs` + `epa.mjs` | `apis/sources/radiation.mjs` | Merge both sources |
| `apis/sources/gdelt.mjs` | `apis/sources/gdelt-space.mjs` | Space/defense GDELT queries |
| `lib/delta/engine.mjs` | `lib/delta/engine.mjs` | Space metric definitions |
| `server.mjs` | `server.mjs` | Port 3118, ideas→digest, `/brief` command, `orbit.html` |
| `apis/briefing.mjs` | `apis/briefing.mjs` | 14 sources, ORBIT naming |

### New Files

| File | Purpose |
|------|---------|
| `apis/sources/sam-gov.mjs` | SAM.gov Opportunities API |
| `apis/sources/launches.mjs` | Launch Library 2 (rate-limited) |
| `apis/sources/spacetrack.mjs` | Space-Track.org USSF catalog |
| `apis/sources/space-news.mjs` | 8 RSS feeds aggregated |
| `apis/sources/dod-contracts.mjs` | defense.gov daily awards page |
| `apis/sources/congress.mjs` | Congress.gov API |
| `apis/sources/arxiv.mjs` | arXiv Atom API |
| `apis/sources/space-weather.mjs` | NOAA SWPC |
| `lib/llm/digest.mjs` | Space Intelligence Digest generator |
| `dashboard/inject.mjs` | synthesize() for space schema |
| `dashboard/public/orbit.html` | Self-contained SPA dashboard |
| `orbit.config.mjs` | ORBIT configuration |
| `diag.mjs` | Source health diagnostics |

---

## Server (server.mjs)

Port: `3118` (vs Crucix's `3117`)

Routes:
- `GET /` — serves `orbit.html` (after first sweep; `loading.html` before)
- `GET /api/data` — full synthesized dashboard JSON
- `GET /api/health` — server health check
- `GET /events` — SSE stream for live updates

Sweep cycle:
1. `fullBriefing()` — runs all 14 sources in parallel (30s timeout each)
2. Save to `runs/latest.json`
3. `synthesize()` — transforms to dashboard schema
4. `memory.addRun(synthesized)` — delta computation + archive
5. `generateDigest()` (optional) — LLM space intelligence narrative
6. Alert evaluation — Telegram/Discord if delta has changes
7. `broadcast()` — push to all SSE clients

Bot commands:
- `/status` — uptime, sources ok, last/next sweep, LLM status
- `/sweep` — trigger manual sweep
- `/brief` — current data summary: delta direction, contract totals, launch status
- `/help` — list commands

---

## Delta Engine Metrics

### Numeric Metrics (% change threshold)
```js
{ key: 'total_contract_value', extract: d => d.contracts?.totalValue, label: 'Total Contract Value', threshold: 10 }
{ key: 'gd_stock', extract: d => d.stocks?.find(s => s.ticker === 'GD')?.price, label: 'GD Stock', threshold: 3 }
{ key: 'lmt_stock', extract: d => d.stocks?.find(s => s.ticker === 'LMT')?.price, label: 'LMT Stock', threshold: 3 }
{ key: 'noc_stock', extract: d => d.stocks?.find(s => s.ticker === 'NOC')?.price, label: 'NOC Stock', threshold: 3 }
{ key: 'rklb_stock', extract: d => d.stocks?.find(s => s.ticker === 'RKLB')?.price, label: 'RKLB Stock', threshold: 5 }
{ key: 'ita_etf', extract: d => d.stocks?.find(s => s.ticker === 'ITA')?.price, label: 'ITA ETF', threshold: 2 }
```

### Count Metrics (absolute change threshold)
```js
{ key: 'launches_upcoming', extract: d => d.launches?.upcoming?.length || 0, label: 'Upcoming Launches', threshold: 2 }
{ key: 'contract_awards', extract: d => d.contracts?.awards?.length || 0, label: 'Contract Awards', threshold: 3 }
{ key: 'procurement_notices', extract: d => d.contracts?.notices?.length || 0, label: 'Procurement Notices', threshold: 5 }
{ key: 'patent_filings', extract: d => d.patents?.recentFilings?.length || 0, label: 'Patent Filings', threshold: 10 }
{ key: 'news_count', extract: d => d.news?.length || 0, label: 'News Items', threshold: 20 }
{ key: 'kp_index', extract: d => d.spaceWeather?.kpIndex || 0, label: 'Kp Index', threshold: 2 }
{ key: 'sources_ok', extract: d => d.meta?.sourcesOk || 0, label: 'Sources OK', threshold: 1 }
```

### Direction Labels
- `'opportunity'` — more contracts/launches = positive signal
- `'quiet'` — less activity detected
- `'mixed'` — mixed signals

---

## Alert Tiers

Inherited from Crucix, adapted for space signals:

| Tier | Cooldown | Max/Hour | Triggers |
|------|----------|----------|---------|
| FLASH | 5 min | 6 | Kp ≥ 7 (severe geomagnetic storm), X-class flare, 5+ critical signals |
| PRIORITY | 30 min | 4 | Kp ≥ 5, M-class flare, large contract award (>$500M), 3+ new awards |
| ROUTINE | 60 min | 2 | Single new major contract, launch schedule change, stock move >5% |

---

## Memory Manager

Inherited wholesale from Crucix `lib/delta/memory.mjs`:

- **Hot memory**: Last 3 runs in `runs/memory/hot.json` (atomic writes, backup safety)
- **Cold storage**: Older runs archived daily to `runs/memory/cold/YYYY-MM-DD.json`
- **Alert decay**: Repeated signals get longer cooldowns (0h → 6h → 12h → 24h)
- **Pruning**: Signals aged >24–48h auto-removed

Compact storage format adapted for space schema:
```js
{
  meta: data.meta,
  stocks: data.stocks,
  contracts: { totalValue, awards: data.contracts?.awards?.length },
  launches: { upcoming: data.launches?.upcoming?.length },
  spaceWeather: data.spaceWeather,
  news: { count: data.news?.length || 0 },
}
```
