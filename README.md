# ORBIT — Space & AI Defense Intelligence Dashboard

> Local intelligence dashboard for space defense market tracking. Built for General Dynamics Mission Systems Space Division.

## What It Is

ORBIT aggregates 14 intelligence sources into a single real-time dashboard covering:

- **Contract Awards & Procurement** — SAM.gov, USASpending, DoD daily awards
- **Launch Activity** — Live countdowns, mission details, orbit destinations (Launch Library 2)
- **Satellite Intelligence** — Military, GPS, SDA constellation, Starlink (CelesTrak + Space-Track.org)
- **Legislative Intelligence** — NDAA language, Space Force budget, Armed Services Committee (Congress.gov)
- **R&D Signals** — arXiv papers in AI/robotics/space, USPTO patent filings
- **Space Weather** — Solar flares, CMEs, Kp index, geomagnetic storm alerts (NOAA SWPC)
- **Defense News** — RSS aggregation from 8 top-tier sources
- **Stocks** — GD, LMT, NOC, RTX, RKLB, KTOS, ITA, XAR + sparklines
- **Radiation** — EPA RadNet + Safecast near 6 nuclear sites

## Architecture

Fork of Crucix (`C:\AI-Tools\Crucix`) — backend engine is unchanged, data sources and dashboard rebuilt for space/defense.

- **Port**: 3118
- **Refresh**: Every 15 minutes
- **Sources**: 14 (vs Crucix's 27)
- **Stack**: Node 22+, Express 5, Globe.gl (3D globe), vanilla JS

## Quick Start

```bash
cd C:\AI-Tools\Space-Dashboard
npm install
cp .env.example .env    # Add your API keys
npm run dev             # Opens browser at http://localhost:3118
```

## Required API Keys (Free)

| Key | Where to Get | Required? |
|-----|-------------|-----------|
| `SAM_GOV_API_KEY` | sam.gov account | Recommended |
| `CONGRESS_API_KEY` | api.congress.gov | Recommended |
| `SPACETRACK_EMAIL` + `SPACETRACK_PASSWORD` | space-track.org account | Optional |
| `LLM_API_KEY` | Anthropic/OpenAI/etc | Optional (for digest) |
| `TELEGRAM_BOT_TOKEN` | BotFather | Optional |
| `DISCORD_BOT_TOKEN` | Discord Dev Portal | Optional |

## Files

```
Space-Dashboard/
├── server.mjs              # Main server + sweep cycle + SSE + bot commands
├── orbit.config.mjs        # All settings (port, LLM, alerts, delta thresholds)
├── package.json
├── .env.example
├── apis/
│   ├── briefing.mjs        # Orchestrates all 14 sources in parallel
│   └── sources/            # 14 source modules (see docs/SOURCES.md)
├── dashboard/
│   ├── inject.mjs          # synthesize() — transforms raw data to dashboard schema
│   └── public/orbit.html   # Self-contained SPA (~1,800 lines)
├── lib/
│   ├── delta/              # Delta engine + memory manager (copied from Crucix)
│   ├── llm/                # 7 LLM providers + digest.mjs
│   └── alerts/             # Telegram + Discord multi-tier alerting
└── docs/
    ├── PLAN.md             # Full implementation plan
    ├── SOURCES.md          # Source-by-source API details
    └── DASHBOARD.md        # Dashboard layout and visual spec
```

## npm Scripts

```bash
npm run dev          # Start server with trace warnings
npm run sweep        # Run one sweep cycle manually
npm run inject       # Run synthesize() on latest.json
npm run diag         # Check all 14 sources (green/red health report)
```

## Dashboard Layout

```
┌──── ORBIT | timestamp | source dots | domain chips (All/Launches/Contracts/AI/Sats) ────┐
│                          │                                                               │
│   3D GLOBE               │   SPACE INTELLIGENCE FEED                                    │
│   • Military sats        │   NASA=blue | SpaceForce=gold | DARPA=purple                 │
│   • GPS constellation    │   DefenseNews=red | SpaceNews=cyan                           │
│   • SDA tracked objects  │                                                               │
│   • Launch arcs          ├─────────────────────────────────────────────────────────────  │
│   • News geo-tags        │   PATENT & R&D ACTIVITY                                      │
│                          │   AI Defense | Satellite Tech | Propulsion | ISR | Quantum   │
├──────────────────────────┴─────────────────────────────────────────────────────────────  │
│  LAUNCH SCHEDULE      │  CONTRACT INTELLIGENCE      │  STOCKS + LLM DIGEST             │
│  Next 10 launches     │  Awards | Notices tabs      │  GD LMT NOC RKLB KTOS            │
│  Live countdown T-3d  │  $45M SpaceX (SDA)          │  mini sparklines                  │
│  Status: GO/TBD/HOLD  │  By agency (NASA/USSF)      │  ─────────────────────           │
│                       │  Procurement close dates    │  Space Intelligence Digest        │
│  [Space Weather bar]  │                             │  (LLM, DIA/NGA analyst style)    │
└───────────────────────┴─────────────────────────────┴───────────────────────────────────┘
```

**Visual identity**: Deep navy (#050A1A) | cyan (#00C8FF) + gold (#FFB800) | IBM Plex Mono + Space Grotesk

## Status

See `docs/PLAN.md` for the full implementation plan and build order.
