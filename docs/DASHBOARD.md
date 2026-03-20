# ORBIT — Dashboard Specification

## Visual Identity

| Property | Value |
|----------|-------|
| Background | Deep navy `#050A1A` |
| Primary accent | Cyan `#00C8FF` |
| Secondary accent | Gold `#FFB800` |
| Alert red | `#FF3B30` |
| Success green | `#34C759` |
| Panel style | Glassmorphism (same as Crucix jarvis.html) |
| Heading font | Space Grotesk (Google Fonts) |
| Mono font | IBM Plex Mono |
| Globe library | Globe.gl + Three.js (CDN) |

---

## Layout

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  TOPBAR: ORBIT | timestamp | source status dots | domain filter chips        │
│          [All] [Launches] [Contracts] [AI & Tech] [Satellites]               │
├──────────────────────┬───────────────────────────────────────────────────────┤
│                      │                                                       │
│   3D GLOBE (Hero)    │   SPACE INTELLIGENCE FEED (RSS + GDELT)              │
│                      │                                                       │
│   Layers:            │   Color-coded by source:                             │
│   • Military sats    │   NASA=blue | SpaceForce=gold | DARPA=purple         │
│     (red dots)       │   DefenseNews=red | SpaceNews=cyan                   │
│   • GPS sats         │   C4ISRNET=orange | AvWeek=gray                      │
│     (gold dots)      │                                                       │
│   • Starlink         ├───────────────────────────────────────────────────── │
│     (dim cyan)       │                                                       │
│   • Launch arcs      │   PATENT & R&D ACTIVITY                              │
│     (animated)       │   6 domain cards:                                    │
│   • News hex bins    │   AI Defense | Satellite Tech | Propulsion           │
│     (geographic)     │   Space-Based ISR | Hypersonic | Quantum Comms       │
│                      │                                                       │
├──────────────────────┴───────────────────────────────────────────────────── │
│                                                                              │
│  [Space Weather Bar] Kp: 3 | Solar Wind: 450 km/s | Status: QUIET           │
│                                                                              │
├────────────────────┬───────────────────────────┬─────────────────────────── │
│                    │                           │                             │
│  LAUNCH SCHEDULE   │  CONTRACT INTELLIGENCE    │  STOCKS + LLM DIGEST      │
│                    │                           │                             │
│  Next 10 launches  │  [Awards] [Notices] tabs  │  GD   $280.50  +1.2%      │
│  Live countdown    │                           │  LMT  $468.20  -0.3%      │
│  T-72:14:32        │  $45M SpaceX (SDA)        │  NOC  $512.10  +0.8%      │
│                    │  $12M Northrop (DARPA)    │  RKLB $18.40   +4.2%      │
│  SpaceX Falcon 9   │  $8M Boeing (NASA)        │  KTOS $28.90   -1.1%      │
│  SDA Tranche 2     │                           │  ITA  $135.20  +0.5%      │
│  Status: GO        │  By Agency:               │                             │
│  Orbit: LEO 1000km │  NASA: $89M (3 awards)    │  ─────────────────────   │
│  Launch: KSC LC-39A│  USSF: $45M (1 award)    │                             │
│                    │  DARPA: $12M (2 awards)   │  SPACE INTELLIGENCE        │
│  Rocket Lab Elec.  │                           │  DIGEST                    │
│  Commercial Resup. │  Open Notices: 7          │                             │
│  Status: TBD       │  Close in <14 days: 2     │  LLM-generated narrative   │
│  Orbit: SSO 525km  │                           │  3–5 paragraphs in         │
│                    │                           │  DIA/NGA analyst style     │
└────────────────────┴───────────────────────────┴─────────────────────────── │
```

---

## Panels

### Topbar
- ORBIT wordmark + source health dots (green/red per source)
- Live timestamp (auto-updates)
- Domain filter chips: All | Launches | Contracts | AI & Tech | Satellites
- Clicking chips filters the news feed and highlights globe layers

### 3D Globe (Hero Panel)
Reuse Globe.gl + Three.js from Crucix `jarvis.html`. Three layers:

1. **Satellite points**
   - Military sats: red, 0.8 opacity
   - GPS constellation: gold, 0.9 opacity
   - Starlink: dim cyan, 0.3 opacity
   - Positions from `estimateSatPosition()` (port from Crucix inject.mjs)

2. **Launch arcs**
   - Animated dashed arcs from launch pad → orbit insertion
   - Upcoming launches: gold
   - Recent launches: green
   - Pad coordinates hardcoded: KSC LC-39A [28.61°N, 80.60°W], Cape SLC-40 [28.56°N, 80.57°W], Vandenberg SLC-4E [34.63°N, 120.61°W], Baikonur [45.92°N, 63.34°E], Mahia NZ [-39.26°S, 177.86°E]

3. **News hex bins**
   - Geographic density heat map of news coverage
   - Color: source-domain color

### Space Weather Bar
Thin persistent bar above the lower panels showing:
- **Kp index** (0–9): geomagnetic activity gauge with color (green/yellow/red)
- **Solar wind speed**: km/s
- **Active alerts**: X-class flare = red chip, M-class = yellow chip, storm = orange chip

Alert level coloring:
- Kp 0–3: green (QUIET)
- Kp 4–5: yellow (UNSETTLED)
- Kp 6–7: orange (ACTIVE/STORM)
- Kp 8–9: red (SEVERE/EXTREME)

### Space Intelligence Feed
- Merged RSS + GDELT results, newest first
- Color-coded left border by source
- Click → opens article in new tab
- Domain filter chips hide/show items by category
- Max 50 items, virtual scroll

### Patent & R&D Activity
6 domain cards in a grid:

| Domain | Keywords |
|--------|---------|
| AI Defense | AI, machine learning, autonomous, neural network + defense/military |
| Satellite Tech | satellite, transponder, orbit, TLE, constellation |
| Propulsion | rocket, propulsion, thruster, ion drive, solid motor |
| Space-Based ISR | imagery, reconnaissance, ISR, GMTI, SAR, EO/IR |
| Hypersonic | hypersonic, HGV, HCM, boost-glide |
| Quantum Comms | quantum, entanglement, QKD, quantum key |

Each card shows: count this period, top 3 recent titles, trend arrow vs previous sweep.

### Launch Schedule
- Next 10 upcoming launches sorted by T-minus
- Countdown timer (live tick for launches <72h)
- Status badge: GO (green) | TBD (yellow) | HOLD (red) | SUCCESS (blue) | FAILURE (gray)
- Orbit destination: LEO, MEO, GEO, HEO, SSO, TLI, etc.
- Launch provider badge: SpaceX, Rocket Lab, ULA, Northrop, etc.
- Click → launch detail modal

### Contract Intelligence
Two tabs:
1. **Awards** — recent contract awards (SAM.gov + USASpending + DoD contracts)
2. **Notices** — open procurement opportunities with close dates

Each award card shows: company, amount ($M), agency, description excerpt, date.
Agency summary sidebar: NASA | USSF | DARPA | NRO total obligated this period.

### Stocks + Digest
Top half: stock ticker grid
- 6 symbols displayed: GD, LMT, NOC, RKLB, KTOS, ITA
- Price, day change %, 5-day sparkline
- Color: green if positive, red if negative

Bottom half: Space Intelligence Digest
- LLM-generated 3–5 paragraph analysis (DIA/NGA analyst style)
- Sections: Contract & procurement activity | Launch activity | AI & tech intelligence | Agency developments | Competitive intelligence
- Closes with 2–3 "watch items" for next 2 weeks
- If LLM not configured: placeholder text with key metrics

---

## Data Schema (synthesized output from inject.mjs)

```js
{
  meta: {
    timestamp: ISO8601,
    sourcesOk: number,
    sourcesFailed: number,
    sourcesQueried: 14
  },
  launches: {
    upcoming: [...10],   // { name, provider, status, t_minus_h, orbit, pad, lat, lon }
    recent: [...10],
    byProvider: { SpaceX: 3, 'Rocket Lab': 2, ... }
  },
  contracts: {
    awards: [...15],     // merged SAM.gov + USASpending + DoD page
    notices: [...10],    // open procurement notices
    byAgency: {
      NASA: { count, totalValue },
      USSF: { count, totalValue },
      DARPA: { count, totalValue }
    },
    totalValue: number
  },
  satellites: {
    militaryCount: number,
    militaryByCountry: { US: number, CN: number, RU: number },
    gpsCount: number,
    starlinkCount: number,
    sdaCount: number,    // estimated from Space-Track filter
    aehfCount: number,
    issPosition: { lat, lon, alt },
    recentLaunches: [...5],
    signals: []
  },
  patents: {
    byDomain: {
      ai_defense: [...],
      satellite_tech: [...],
      propulsion: [...],
      space_isr: [...],
      hypersonic: [...],
      quantum_comms: [...]
    },
    recentFilings: [...20],
    signals: []
  },
  stocks: [
    { ticker, name, price, change, changePct, sparkline: [5 closes] }
  ],
  news: [
    { title, source, url, date, domain, color }  // merged RSS + GDELT
  ],
  spaceWeather: {
    kpIndex: number,      // 0-9
    kpLabel: string,      // QUIET/UNSETTLED/ACTIVE/STORM/SEVERE/EXTREME
    solarWindSpeed: number,  // km/s
    alerts: [...],        // active NOAA alerts
    activeFlares: [...],
    stormLevel: number    // G0-G5
  },
  radiation: {
    sites: [...6],
    epaReadings: [...],
    anomalies: [...]
  },
  digest: {
    text: string,
    generatedAt: ISO8601,
    provider: string,
    model: string
  } | null,
  delta: {
    summary: { direction, totalChanges, criticalChanges },
    signals: { new, escalated, deescalated }
  },
  health: [
    { n: 'SAM.gov', err: false, stale: false },
    ...
  ]
}
```

---

## Delta Engine (lib/delta/engine.mjs)

Space-specific metric definitions replacing Crucix's financial metrics:

```js
// NUMERIC_METRICS — % change threshold
const DEFAULT_NUMERIC_THRESHOLDS = {
  total_contract_value: 10,  // % change to flag
  gd_stock: 3,
  lmt_stock: 3,
  noc_stock: 3,
  rklb_stock: 5,
  ita_etf: 2,
};

// COUNT_METRICS — absolute change threshold
const DEFAULT_COUNT_THRESHOLDS = {
  launches_upcoming: 2,       // ±2 launches added/removed
  contract_awards: 3,         // ±3 new awards
  procurement_notices: 5,     // ±5 new notices
  patent_filings: 10,         // ±10 new filings
  news_count: 20,             // ±20 news items
  kp_index: 2,                // ±2 Kp points (space weather)
  sources_ok: 1,              // any source going down matters
};

// Direction labels
// 'opportunity' (more contracts/launches = good signal)
// 'quiet' (less activity)
// 'mixed'
```

---

## LLM Space Digest (lib/llm/digest.mjs)

Replaces Crucix's `ideas.mjs`. System prompt instructs the LLM to write like a DIA/NGA analyst:

**Sections:**
1. Contract & procurement activity (who won what, what's still open)
2. Launch activity (recent + upcoming, notable payloads)
3. AI & tech intelligence (patents, R&D signals, arXiv papers)
4. Agency developments (SDA, NASA, DARPA, USSF)
5. Competitive intelligence (who's winning contracts, market share shifts)
6. Watch items: 2–3 items to monitor in the next 2 weeks

**Context injected** (~6KB compact):
- Contract amounts by agency
- Launch names and status
- Patent counts by domain
- Stock moves (major defense names)
- Delta direction and critical changes
- `meta.sourcesFailed` if any sources are down: "Note: SAM.gov unavailable this sweep"
