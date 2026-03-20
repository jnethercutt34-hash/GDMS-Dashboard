// Launch Library 2 — Upcoming and recent rocket launches
// RATE LIMIT: 15 req/hr on free tier — module-scope cache enforced
import { safeFetch } from '../utils/fetch.mjs';

const BASE = 'https://ll.thespacedevs.com/2.2.0';
const CACHE_TTL_MS = 14 * 60 * 1000; // 14 minutes — safely under 15 req/hr
let _cache = null;
let _cacheTime = 0;

export async function fetchLaunches() {
  if (_cache && Date.now() - _cacheTime < CACHE_TTL_MS) return _cache;

  const [upcoming, previous] = await Promise.allSettled([
    safeFetch(`${BASE}/launch/upcoming/?limit=15&mode=detailed`),
    safeFetch(`${BASE}/launch/previous/?limit=10&mode=detailed`),
  ]);

  const result = {
    upcoming: upcoming.status === 'fulfilled' && !upcoming.value?.error
      ? (upcoming.value?.results || []).map(normalizeLaunch)
      : [],
    recent: previous.status === 'fulfilled' && !previous.value?.error
      ? (previous.value?.results || []).map(normalizeLaunch)
      : [],
    source: 'launchapi.space',
  };

  _cache = result;
  _cacheTime = Date.now();
  return result;
}

function normalizeLaunch(l) {
  const launchTime = l.window_start ? new Date(l.window_start) : null;
  const tMinusH = launchTime ? (launchTime - Date.now()) / 3600000 : null;
  return {
    id: l.id,
    name: l.name || '',
    provider: l.launch_service_provider?.name || '',
    status: l.status?.abbrev || 'TBD',
    statusName: l.status?.name || '',
    windowStart: l.window_start || null,
    tMinusH: tMinusH !== null ? Math.round(tMinusH * 10) / 10 : null,
    orbit: l.mission?.orbit?.abbrev || l.mission?.orbit?.name || '',
    pad: l.pad?.name || '',
    padLat: parseFloat(l.pad?.latitude || 0),
    padLon: parseFloat(l.pad?.longitude || 0),
    missionName: l.mission?.name || '',
    missionType: l.mission?.type || '',
    description: (l.mission?.description || '').slice(0, 200),
    isGovernment: /NASA|USSF|NRO|DARPA|SDA|DoD/i.test(l.mission?.name || '') ||
                  /NASA|USSF|NRO|DARPA|SDA|DoD/i.test(l.mission?.type || ''),
    infoUrl: l.infoURLs?.[0]?.url || null,
    webcastUrl: l.vidURLs?.[0]?.url || null,
  };
}
