// CelesTrak — Satellite TLE data (military, GPS, Starlink, ISS)
import { safeFetch } from '../utils/fetch.mjs';

const BASE = 'https://celestrak.org/NORAD/elements/gp.php';
const GROUPS = {
  military: 'military',
  gps:      'gps-ops',
  starlink: 'starlink',
  stations: 'stations',
};

export async function fetchSatellites() {
  const results = await Promise.allSettled(
    Object.entries(GROUPS).map(([key, group]) =>
      safeFetch(`${BASE}?GROUP=${group}&FORMAT=json`).then(data => ({ key, data }))
    )
  );

  const out = { military: [], gps: [], starlink: [], iss: null, source: 'celestrak.org' };

  for (const r of results) {
    if (r.status !== 'fulfilled' || r.value?.data?.error) continue;
    const { key, data } = r.value;
    if (!Array.isArray(data)) continue;

    if (key === 'military') out.military = data.slice(0, 150).map(normalizeSat);
    if (key === 'gps')      out.gps = data.map(normalizeSat);
    if (key === 'starlink') out.starlink = data.slice(0, 200).map(normalizeSat); // cap at 200 for performance
    if (key === 'stations') {
      const iss = data.find(s => s.OBJECT_NAME?.includes('ISS') || s.OBJECT_NAME?.includes('ZARYA'));
      if (iss) out.iss = normalizeSat(iss);
    }
  }

  out.militaryCount = out.military.length;
  out.gpsCount = out.gps.length;
  out.starlinkCount = out.starlink.length; // note: actual count, not the ~5000 total
  return out;
}

function normalizeSat(s) {
  return {
    name: s.OBJECT_NAME || '',
    noradId: s.NORAD_CAT_ID || '',
    epoch: s.EPOCH || '',
    inclination: parseFloat(s.INCLINATION || 0),
    altitude: Math.round(((parseFloat(s.APOAPSIS || 0) + parseFloat(s.PERIAPSIS || 0)) / 2)),
    period: parseFloat(s.PERIOD || 0),
    country: s.COUNTRY_CODE || '',
    tle1: s.TLE_LINE1 || '',
    tle2: s.TLE_LINE2 || '',
  };
}
