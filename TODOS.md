# Space Engineer Dashboard — TODOS

## P1 — High Priority

### Historical Trend Data
**What:** Keep last 90 daily snapshots in `runs/history/YYYY-MM-DD.json`. Show 30-day trend arrows next to contract totals, patent counts, and stock movements in the dashboard.
**Why:** Currently the dashboard is stateless — delta engine only compares one sweep back. With history, the Gemini digest can say "Boeing up 40% in contract wins this month vs last month" and the dashboard can show sparkline trends.
**How to start:** In `briefing.mjs` `fullBriefing()`, after writing `latest.json`, copy it to `runs/history/YYYY-MM-DD.json`. In `inject.mjs`, load the last 30 history files and compute deltas. In `orbit.html`, add up/down arrows next to panel badges.
**Effort:** M
**Depends on:** Nothing — can start immediately.

### Company Profile Drill-Down
**What:** Clicking any company name anywhere in the dashboard (contracts, news, patents, stocks) opens an internal modal showing ALL their activity across every source — contracts, patents, launches, stock, news mentions — unified in one view.
**Why:** Transforms the dashboard from a feed into a competitive intelligence research tool. One click on "Northrop Grumman" shows their full space defense footprint.
**How to start:** Add a company index in `inject.mjs` that groups all items by normalized vendor name. Build a modal (similar to the patent drill-down modal already built) that renders the company profile.
**Effort:** L
**Depends on:** Nothing, but more valuable after Historical Trend Data is in.

### Keyword Watchlist
**What:** User-configurable list of keywords/company names (e.g. "GDMS", "SDA Tranche 2", "Next-Gen OPIR"). Any time a watched term appears in contracts, news, patents, or congressional records, it gets highlighted in gold and sorted to the top of every panel automatically.
**Why:** Generalizes the GDMS detection already built. Lets you track your program, your competitors, and key program names across all sources simultaneously.
**How to start:** Add `WATCHLIST` array to `orbit.config.mjs`. In `inject.mjs`, run a watchlist scan across all synthesized items and add a `watched: true` flag. In `orbit.html`, extend the GDMS highlight logic to use the flag.
**Effort:** M
**Depends on:** Nothing — GDMS detection is the prototype.

---

## P2 — Medium Priority

### Minimal Test Suite
**What:** Node built-in test runner (`node:test`) covering the three areas most likely to regress silently: agency bucketing logic, GDMS detection regex, and Gemini quota guard daily reset.
**Why:** Zero test coverage today. These three areas have the most complex conditional logic and are touched most often as features are added.
**How to start:** Create `test/inject.test.mjs` and `test/gemini-quota.test.mjs`. Run with `node --test`.
**Effort:** S
**Depends on:** Nothing.
