// ORBIT Briefing Engine — runs all 14 sources in parallel
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import { fetchSamGov } from './sources/sam-gov.mjs';
import { fetchUsaSpending } from './sources/usaspending.mjs';
import { fetchLaunches } from './sources/launches.mjs';
import { fetchSatellites } from './sources/satellites.mjs';
import { fetchSpaceTrack } from './sources/spacetrack.mjs';
import { fetchPatents } from './sources/patents.mjs';
import { fetchStocks } from './sources/stocks.mjs';
import { fetchSpaceNews } from './sources/space-news.mjs';
import { fetchDodContracts } from './sources/dod-contracts.mjs';
import { fetchCongress } from './sources/congress.mjs';
import { fetchArxiv } from './sources/arxiv.mjs';
import { fetchGdeltSpace } from './sources/gdelt-space.mjs';
import { fetchSpaceWeather } from './sources/space-weather.mjs';
import { fetchRadiation } from './sources/radiation.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RUNS_DIR = join(__dirname, '..', 'runs');

const SOURCES = [
  { key: 'samGov',       fn: fetchSamGov },
  { key: 'usaSpending',  fn: fetchUsaSpending },
  { key: 'launches',     fn: fetchLaunches },
  { key: 'satellites',   fn: fetchSatellites },
  { key: 'spaceTrack',   fn: fetchSpaceTrack },
  { key: 'patents',      fn: fetchPatents },
  { key: 'stocks',       fn: fetchStocks },
  { key: 'spaceNews',    fn: fetchSpaceNews },
  { key: 'dodContracts', fn: fetchDodContracts },
  { key: 'congress',     fn: fetchCongress },
  { key: 'arxiv',        fn: fetchArxiv },
  { key: 'gdeltSpace',   fn: fetchGdeltSpace },
  { key: 'spaceWeather', fn: fetchSpaceWeather },
  { key: 'radiation',    fn: fetchRadiation },
];

const SOURCE_TIMEOUT_MS = 25000;

function timeout(ms, key) {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`source timeout after ${ms}ms`)), ms)
  );
}

export async function runSource(source) {
  const start = Date.now();
  try {
    const data = await Promise.race([source.fn(), timeout(SOURCE_TIMEOUT_MS, source.key)]);
    return { key: source.key, data, ok: !data?.error, ms: Date.now() - start };
  } catch (err) {
    return { key: source.key, data: { error: err.message }, ok: false, ms: Date.now() - start };
  }
}

export async function fullBriefing() {
  const start = Date.now();
  console.log(`[ORBIT] Sweep starting — ${new Date().toISOString()}`);

  const results = await Promise.allSettled(SOURCES.map(s => runSource(s)));

  const raw = { meta: { timestamp: new Date().toISOString(), sources: {} } };
  let ok = 0, failed = 0;

  for (const result of results) {
    if (result.status === 'fulfilled') {
      const { key, data, ok: sourceOk, ms } = result.value;
      raw[key] = data;
      raw.meta.sources[key] = { ok: sourceOk, ms };
      sourceOk ? ok++ : failed++;
    }
  }

  raw.meta.sourcesOk = ok;
  raw.meta.sourcesFailed = failed;
  raw.meta.sourcesQueried = SOURCES.length;
  raw.meta.sweepMs = Date.now() - start;

  console.log(`[ORBIT] Sweep complete — ${ok}/${SOURCES.length} sources OK (${Date.now() - start}ms)`);

  mkdirSync(RUNS_DIR, { recursive: true });
  writeFileSync(join(RUNS_DIR, 'latest.json'), JSON.stringify(raw, null, 2));

  return raw;
}

// Run directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fullBriefing().then(r => console.log(JSON.stringify(r.meta, null, 2)));
}
