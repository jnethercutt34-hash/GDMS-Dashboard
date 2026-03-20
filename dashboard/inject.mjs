// synthesize() — transforms raw briefing output into ORBIT dashboard schema
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

export function synthesize(raw) {
  if (!raw) throw new Error('synthesize() called with null raw data');

  return {
    meta: raw.meta || {},
    launches:     launchesFromRaw(raw),
    contracts:    contractsFromRaw(raw),
    satellites:   satellitesFromRaw(raw),
    patents:      patentsFromRaw(raw),
    stocks:       stocksFromRaw(raw),
    news:         newsFromRaw(raw),
    spaceWeather: spaceWeatherFromRaw(raw),
    radiation:    radiationFromRaw(raw),
    digest:       null,  // populated by server.mjs after LLM call
    delta:        null,  // populated by delta engine
    health:       buildHealth(raw),
  };
}

function launchesFromRaw(raw) {
  const data = raw.launches || {};
  return {
    upcoming: (data.upcoming || []).slice(0, 10),
    recent:   (data.recent || []).slice(0, 10),
    byProvider: groupBy(data.upcoming || [], 'provider'),
  };
}

function contractsFromRaw(raw) {
  // Merge SAM.gov + USASpending + DoD — deduplicate by vendor+amount composite key
  const samAwards     = (raw.samGov?.awards     || []).map(a => ({ ...a, _src: 'sam' }));
  const usaAwards     = (raw.usaSpending?.awards || []).map(a => ({ ...a, _src: 'usa' }));
  const dodAwards     = (raw.dodContracts?.awards || []).map(a => ({ ...a, _src: 'dod' }));
  const samNotices    = raw.samGov?.notices || [];

  // Dedup: normalize vendor name + round amount to nearest $10k
  const seen = new Set();
  const awards = [];
  for (const a of [...samAwards, ...usaAwards, ...dodAwards]) {
    const vendorKey = (a.vendor || a.description || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);
    const amountKey = Math.round((a.amount || 0) / 10000);
    const key = `${vendorKey}_${amountKey}`;
    if (seen.has(key)) continue;
    seen.add(key);
    awards.push(a);
  }

  // Tag GDMS awards before sorting
  const GDMS_RE = /general dynamics|gdms/i;
  for (const a of awards) {
    if (GDMS_RE.test(a.vendor || '') || GDMS_RE.test(a.description || '')) a.gdms = true;
  }

  // Sort: GDMS first, then by amount descending
  awards.sort((a, b) => {
    if (a.gdms && !b.gdms) return -1;
    if (!a.gdms && b.gdms) return 1;
    return (b.amount || 0) - (a.amount || 0);
  });

  const totalValue = awards.reduce((s, a) => s + (a.amount || 0), 0);
  const byAgency = buildAgencyTotals(awards);

  return {
    awards: awards.slice(0, 20),
    notices: samNotices.slice(0, 15),
    byAgency,
    totalValue,
  };
}

function satellitesFromRaw(raw) {
  const cel    = raw.satellites  || {};
  const spTrack = raw.spaceTrack || {};
  return {
    militaryCount:   cel.militaryCount || 0,
    gpsCount:        cel.gpsCount      || 0,
    starlinkCount:   cel.starlinkCount || 0,
    sdaEstimate:     spTrack.sdaEstimate || 0,
    issPosition:     estimateIssPosition(cel.iss),
    militarySats:    cel.military || [],
    gpsSats:         cel.gps     || [],
    starlinkSample:  cel.starlink || [],
    signals:         [],
  };
}

function patentsFromRaw(raw) {
  return raw.patents || { byDomain: {}, recentFilings: [], signals: [] };
}

function stocksFromRaw(raw) {
  return raw.stocks?.stocks || [];
}

function newsFromRaw(raw) {
  const rss   = (raw.spaceNews?.items   || []).map(i => ({ ...i, _src: 'rss' }));
  const gdelt = (raw.gdeltSpace?.articles || []).map(a => ({
    title: a.title, url: a.url, date: a.date, source: 'GDELT',
    color: '#5AC8FA', domain: 'general', _src: 'gdelt',
  }));
  const all = [...rss, ...gdelt];
  all.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return all.slice(0, 50);
}

function spaceWeatherFromRaw(raw) {
  return raw.spaceWeather || { kpIndex: 0, kpLabel: 'UNKNOWN', alerts: [], activeFlares: [], stormLevel: 0 };
}

function radiationFromRaw(raw) {
  return raw.radiation || { sites: [], anomalies: [] };
}

function buildHealth(raw) {
  const sources = [
    'samGov','usaSpending','launches','satellites','spaceTrack',
    'patents','stocks','spaceNews','dodContracts','congress',
    'arxiv','gdeltSpace','spaceWeather','radiation',
  ];
  return sources.map(n => ({
    n,
    err: !!(raw[n]?.error),
    stale: false,
    ms: raw.meta?.sources?.[n]?.ms || 0,
  }));
}

function estimateIssPosition(iss) {
  if (!iss) return { lat: 0, lon: 0, alt: 408 };
  // Simple linear interpolation from TLE epoch — approximate only
  return { lat: 0, lon: 0, alt: 408, estimated: true };
}

function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const k = item[key] || 'Unknown';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
}

function buildAgencyTotals(awards) {
  const agencies = { NASA: { count: 0, totalValue: 0 }, USSF: { count: 0, totalValue: 0 }, DARPA: { count: 0, totalValue: 0 }, NRO: { count: 0, totalValue: 0 }, OTHER: { count: 0, totalValue: 0 } };
  for (const a of awards) {
    // DoD scraper sets `branch`; SAM/USASpending set `agency` — check both
    const ag = `${a.agency || ''} ${a.branch || ''}`;
    const key = /NASA|National Aeronautics/i.test(ag) ? 'NASA'
      : /Space Force|USSF|SSC|SDA|Air Force/i.test(ag) ? 'USSF'
      : /DARPA/i.test(ag) ? 'DARPA'
      : /NRO|National Reconnaissance/i.test(ag) ? 'NRO'
      : 'OTHER';
    agencies[key].count++;
    agencies[key].totalValue += a.amount || 0;
  }
  return agencies;
}

// Run directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const raw = JSON.parse(readFileSync(join(ROOT, 'runs', 'latest.json'), 'utf8'));
  const result = synthesize(raw);
  console.log(JSON.stringify(result.meta, null, 2));
  console.log('Contracts:', result.contracts.awards.length, '| News:', result.news.length, '| Stocks:', result.stocks.length);
}
