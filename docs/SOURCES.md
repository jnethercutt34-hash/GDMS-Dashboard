# ORBIT — Data Sources Reference

14 sources total. 5 adapted from Crucix, 9 new.

---

## Source Summary

| # | File | Origin | Auth Required |
|---|------|---------|--------------|
| 1 | `sam-gov.mjs` | NEW | Free API key (sam.gov account) |
| 2 | `usaspending.mjs` | Crucix (adapted) | None |
| 3 | `launches.mjs` | NEW | None (15 req/hr free tier) |
| 4 | `satellites.mjs` | Crucix `space.mjs` (adapted) | None (CelesTrak) |
| 5 | `spacetrack.mjs` | NEW | Free account (space-track.org) |
| 6 | `patents.mjs` | Crucix (adapted, space keywords) | None |
| 7 | `stocks.mjs` | Crucix `yfinance.mjs` (adapted symbols) | None (Yahoo Finance) |
| 8 | `space-news.mjs` | NEW | None (RSS) |
| 9 | `dod-contracts.mjs` | NEW | None (scrape) |
| 10 | `congress.mjs` | NEW | Free API key (api.congress.gov) |
| 11 | `arxiv.mjs` | NEW | None |
| 12 | `gdelt-space.mjs` | Crucix `gdelt.mjs` (adapted queries) | None |
| 13 | `space-weather.mjs` | NEW | None (NOAA free API) |
| 14 | `radiation.mjs` | Crucix `safecast.mjs` + `epa.mjs` merged | None |

---

## Source Details

### 1. SAM.gov (`sam-gov.mjs`)

**Why**: Federal procurement notices + contract awards. Primary source for upcoming bid opportunities.

```
GET https://api.sam.gov/opportunities/v2/search?
  api_key=KEY&limit=25&ptype=o,k
  &deptname=NASA,Air Force,Space Development Agency,DARPA,NRO
  &keywords=satellite,space,SDA,orbital,launch vehicle
```

- Two parallel queries: by department + by NAICS codes (336414, 517410, 541715)
- If `SAM_GOV_API_KEY` not set: return `{ error, awards:[], notices:[] }` gracefully
- Cache last successful response on 429
- Register at sam.gov — key activates in 24–48h

---

### 2. USASpending (`usaspending.mjs`)

**Why**: Federal contract spending history, no auth required. Good fallback when SAM.gov key is pending.

```
POST https://api.usaspending.gov/api/v2/search/spending_by_award/
  {
    filters: {
      keywords: ['satellite', 'space', 'SDA', 'orbital', 'launch vehicle', 'spacecraft', 'USSF'],
      agencies: [{ name: 'NASA' }, { name: 'Space Force' }, { name: 'DARPA' }, { name: 'NRO' }],
      time_period: [{ start_date: 30_days_ago, end_date: today }],
      award_type_codes: ['A', 'B', 'C', 'D']
    },
    limit: 25, sort: 'Award Amount', order: 'desc'
  }
```

- No auth, updated daily
- Adapted from Crucix — swap `['defense', 'military']` keywords for space/SDA keywords
- Add agency filters: NASA, Space Force, DARPA, NRO, MDA

---

### 3. Launch Library 2 (`launches.mjs`)

**Why**: Upcoming and recent rocket launches with full mission details — vehicle, payload, orbit, countdown.

```
GET https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=15&mode=detailed
GET https://ll.thespacedevs.com/2.2.0/launch/previous/?limit=15&mode=detailed
```

- **CRITICAL**: Free tier = 15 req/hr — module-scope cache, re-fetch only if `Date.now() - _cacheTime > 14min`
- Signal: flag any launch within 72h, any gov/defense payload
- Launch pad coordinates hardcoded: KSC LC-39A, Cape SLC-40, Vandenberg SLC-4E, Baikonur, Mahia (NZ)

---

### 4. Satellites / CelesTrak (`satellites.mjs`)

**Why**: Military sats, GPS constellation, Starlink, SDA estimated, ISS position.

Adapted from `C:\AI-Tools\Crucix\apis\sources\space.mjs` — add AEHF/WGS/SBIRS groups.

```
GET https://celestrak.org/SOCRATES/query.php?GROUP=military&FORMAT=json
GET https://celestrak.org/SOCRATES/query.php?GROUP=gps-ops&FORMAT=json
GET https://celestrak.org/SOCRATES/query.php?GROUP=starlink&FORMAT=json
GET https://celestrak.org/SOCRATES/query.php?GROUP=science&FORMAT=json  (ISS)
```

---

### 5. Space-Track.org (`spacetrack.mjs`)

**Why**: Official USSF satellite catalog — authoritative military/gov sat data, accurate SDA constellation tracking.

```
POST https://www.space-track.org/ajaxauth/login
  { identity: EMAIL, password: PASSWORD }

GET https://www.space-track.org/basicspacedata/query/class/gp/OBJECT_TYPE/PAYLOAD/COUNTRY_CODE/US/orderby/LAUNCH_DATE%20desc/limit/100/format/json

GET https://www.space-track.org/basicspacedata/query/class/gp/OBJECT_TYPE/PAYLOAD/PERIOD/1..128/INCLINATION/85..98/orderby/LAUNCH_DATE%20desc/limit/200/format/json
```

- Login once per sweep; session cookie reused
- Gracefully deactivates if `SPACETRACK_EMAIL` / `SPACETRACK_PASSWORD` not set
- Supplements (not replaces) `satellites.mjs` — merge in `synthesize()`
- SDA Tranche estimate: filter US payloads launched 2019+, LEO alt 950–1200km, polar inclination
- Register at space-track.org (free, US person / org required)

---

### 6. Patents (`patents.mjs`)

**Why**: USPTO filings are a leading indicator of R&D investment direction. 12–18 month lag to DARPA procurement.

Adapted from Crucix `patents.mjs` — swap domain keywords for space/AI/defense domains.

```
GET https://api.patentsview.org/patents/query
  ?q={"_and":[{"_text_phrase":{"patent_abstract":"satellite"}},{"_gte":{"patent_date":"YYYY-MM-DD"}}]}
  &f=["patent_number","patent_title","patent_date","assignee_organization"]
  &s=[{"patent_date":"desc"}]&o={"per_page":25}
```

Domains: AI Defense, Satellite Tech, Propulsion, Space-Based ISR, Hypersonic, Quantum Comms

---

### 7. Stocks (`stocks.mjs`)

**Why**: Defense sector equities as market signal for sector health.

Adapted from Crucix `yfinance.mjs` — replace general market symbols with space/defense.

```
GET https://query1.finance.yahoo.com/v8/finance/chart/GD?interval=1d&range=5d
```

Symbols: GD, LMT, NOC, RTX, BA, RKLB, KTOS, BWXT, LDOS, BAH, ITA (ETF), XAR (ETF), SPY

---

### 8. Space News RSS (`space-news.mjs`)

**Why**: 8 top-tier industry publications aggregated in one feed, color-coded by source.

Copy `fetchRSS()` from `C:\AI-Tools\Crucix\dashboard\inject.mjs` (lines ~106–125).

| Feed | URL | Color |
|------|-----|-------|
| SpaceNews | `https://spacenews.com/feed/` | cyan |
| DefenseNews | `https://www.defensenews.com/arc/outboundfeeds/rss/` | red |
| C4ISRNET | `https://www.c4isrnet.com/arc/outboundfeeds/rss/` | orange |
| NASA | `https://www.nasa.gov/news-release/feed/` | blue |
| DARPA | `https://www.darpa.mil/rss/news.xml` | purple |
| SpaceForce.mil | `https://www.spaceforce.mil/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=1060` | gold |
| Aviation Week | `https://aviationweek.com/rss` | gray |
| Space Review | `https://www.thespacereview.com/rss.xml` | teal |

- Use `Promise.allSettled()` — one dead URL doesn't block others
- Some of these URLs may be unstable; fall back to scraping if needed

---

### 9. DoD Contracts (`dod-contracts.mjs`)

**Why**: defense.gov publishes daily award summaries faster than SAM.gov propagates them.

```
GET https://www.defense.gov/News/Contracts/
# HTML page — parse for contract announcement blocks
# Published daily by 5pm ET on business days
```

- No auth, no key — simple GET + HTML parsing
- Filter for space keywords: satellite, space, launch, SDA, orbital, spacecraft, missile defense, radar
- Output: company, amount, description, award date, contracting office

Also try RSS:
```
GET https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=9&Site=945
```

---

### 10. Congress.gov (`congress.mjs`)

**Why**: NDAA language shapes programs years before contracts. Budget authorization intelligence is critical for bid/no-bid decisions.

```
GET https://api.congress.gov/v3/bill?
  api_key=KEY&format=json&limit=20&congress=118&type=s
  &query=space+force+authorization OR defense+space

GET https://api.congress.gov/v3/bill?
  api_key=KEY&format=json&limit=20&congress=118&type=hr
  &query=national+defense+authorization

GET https://api.congress.gov/v3/summaries?
  api_key=KEY&format=json&limit=10&fromDateTime=LAST_30_DAYS
```

- Free API key at api.congress.gov (instant, no wait)
- Focus: NDAA sections, Space Force budget authorization, NASA Authorization
- Signal: flag any bill that advances out of committee or receives floor vote

---

### 11. arXiv (`arxiv.mjs`)

**Why**: Research papers precede procurement by 3–5 years. cs.AI + aerospace papers tell you what DARPA will fund next.

```
GET https://export.arxiv.org/api/query?
  search_query=cat:cs.AI+AND+(space+OR+satellite+OR+defense+OR+autonomous)
  &start=0&max_results=20&sortBy=submittedDate&sortOrder=descending

GET https://export.arxiv.org/api/query?
  search_query=cat:cs.RO+AND+(space+OR+satellite+OR+defense)
  &start=0&max_results=10

GET https://export.arxiv.org/api/query?
  search_query=(cat:astro-ph.IM+OR+cat:eess.SP)+AND+(satellite+OR+SDA+OR+hypersonic)
  &start=0&max_results=10
```

- No API key, no rate limit (be courteous — one set of queries per sweep)
- Response is Atom XML — parse with RSS XML parser from `space-news.mjs`
- Signal: flag papers from DARPA-affiliated authors or papers with 10+ citations in past 30 days
- Watch orgs: DARPA, Lockheed, Northrop, Boeing, JPL, MIT Lincoln Lab, AFRL

---

### 12. GDELT Space (`gdelt-space.mjs`)

**Why**: Global news events database — geo-tagged coverage of space/defense topics worldwide.

Adapted from Crucix `gdelt.mjs` — change queries to space/AI topics.

```
GET https://api.gdeltproject.org/api/v2/doc/doc?
  query=space+satellite+defense+SDA+OR+launch+vehicle+OR+space+force
  &mode=artlist&maxrecords=25&format=json&timespan=24h
```

---

### 13. Space Weather (`space-weather.mjs`)

**Why**: Solar flares and CMEs directly impact satellite operations — core engineering intelligence for GDMS Space.

```
GET https://services.swpc.noaa.gov/products/alerts.json        # Active alerts
GET https://services.swpc.noaa.gov/json/planetary_k_index_1m.json  # Kp index (0-9)
GET https://services.swpc.noaa.gov/json/solar-wind/mag-5-minute.json  # Solar wind speed
```

- No API key, no rate limit (NOAA public API)
- Alert levels to surface:
  - X-class solar flares → FLASH alert (satellite disruption)
  - M-class flares → PRIORITY alert
  - Geomagnetic storms G3+ → PRIORITY alert
  - Kp ≥ 5 → PRIORITY | Kp ≥ 7 → FLASH

---

### 14. Radiation (`radiation.mjs`)

**Why**: EPA RadNet + Safecast data near nuclear sites. Merged from two Crucix sources.

Adapted from Crucix `safecast.mjs` + `epa.mjs` — same nuclear sites, same EPA RadNet logic.

Sites monitored: Zaporizhzhia, Chernobyl, Bushehr, Yongbyon, Fukushima, Dimona

---

## Why These Sources?

**Space weather** — Solar flares and CMEs directly impact satellite operations — core engineering intelligence.

**arXiv** — Research papers precede procurement by 3–5 years. Tracking cs.AI + aerospace papers tells you what DARPA will fund next.

**Congress.gov** — NDAA language shapes programs years before contracts. Budget authorization intelligence is critical for bid/no-bid decisions.

**DoD Contracts page** — defense.gov publishes daily contract award summaries faster than SAM.gov propagates them — better freshness for high-value awards.

**Space-Track.org** — CelesTrak approximates military satellite data; Space-Track.org is the authoritative USSF source with more accurate SDA constellation tracking.
