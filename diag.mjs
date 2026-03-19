// ORBIT Diagnostic Tool — health check all 14 sources
import { runSource } from './apis/briefing.mjs';
import { fetchSamGov }      from './apis/sources/sam-gov.mjs';
import { fetchUsaSpending } from './apis/sources/usaspending.mjs';
import { fetchLaunches }    from './apis/sources/launches.mjs';
import { fetchSatellites }  from './apis/sources/satellites.mjs';
import { fetchSpaceTrack }  from './apis/sources/spacetrack.mjs';
import { fetchPatents }     from './apis/sources/patents.mjs';
import { fetchStocks }      from './apis/sources/stocks.mjs';
import { fetchSpaceNews }   from './apis/sources/space-news.mjs';
import { fetchDodContracts }from './apis/sources/dod-contracts.mjs';
import { fetchCongress }    from './apis/sources/congress.mjs';
import { fetchArxiv }       from './apis/sources/arxiv.mjs';
import { fetchGdeltSpace }  from './apis/sources/gdelt-space.mjs';
import { fetchSpaceWeather }from './apis/sources/space-weather.mjs';
import { fetchRadiation }   from './apis/sources/radiation.mjs';

const SOURCES = [
  { key: 'SAM.gov',       fn: fetchSamGov },
  { key: 'USASpending',   fn: fetchUsaSpending },
  { key: 'Launches',      fn: fetchLaunches },
  { key: 'Satellites',    fn: fetchSatellites },
  { key: 'SpaceTrack',    fn: fetchSpaceTrack },
  { key: 'Patents',       fn: fetchPatents },
  { key: 'Stocks',        fn: fetchStocks },
  { key: 'Space News',    fn: fetchSpaceNews },
  { key: 'DoD Contracts', fn: fetchDodContracts },
  { key: 'Congress',      fn: fetchCongress },
  { key: 'arXiv',         fn: fetchArxiv },
  { key: 'GDELT',         fn: fetchGdeltSpace },
  { key: 'Space Weather', fn: fetchSpaceWeather },
  { key: 'Radiation',     fn: fetchRadiation },
];

console.log('\n  ORBIT — Source Diagnostics\n  ' + '─'.repeat(40));

const results = await Promise.allSettled(
  SOURCES.map(async s => {
    const start = Date.now();
    try {
      const data = await s.fn();
      const ok = !data?.error && !data?.stale;
      const ms = Date.now() - start;
      return { key: s.key, ok, ms, note: data?.error || (data?.stale ? 'stale' : '') };
    } catch (err) {
      return { key: s.key, ok: false, ms: Date.now() - start, note: err.message };
    }
  })
);

let passed = 0, failed = 0;
for (const r of results) {
  const { key, ok, ms, note } = r.value || { key: '?', ok: false, ms: 0, note: 'promise rejected' };
  const icon  = ok ? '✅' : '❌';
  const label = key.padEnd(16);
  const time  = `${ms}ms`.padStart(7);
  const extra = note ? `  (${note})` : '';
  console.log(`  ${icon}  ${label}  ${time}${extra}`);
  ok ? passed++ : failed++;
}

console.log(`\n  ${passed}/${SOURCES.length} sources OK\n`);
