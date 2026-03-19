// Space-Track.org — USSF authoritative satellite catalog
// Requires SPACETRACK_EMAIL + SPACETRACK_PASSWORD (free US account)
import { loadEnv } from '../utils/env.mjs';

const BASE = 'https://www.space-track.org';

export async function fetchSpaceTrack() {
  const env = loadEnv();
  if (!env.SPACETRACK_EMAIL || !env.SPACETRACK_PASSWORD) {
    return { error: 'no_credentials', satellites: [], sdaEstimate: 0 };
  }

  try {
    // Login
    const loginRes = await fetch(`${BASE}/ajaxauth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'ORBIT/1.0' },
      body: `identity=${encodeURIComponent(env.SPACETRACK_EMAIL)}&password=${encodeURIComponent(env.SPACETRACK_PASSWORD)}`,
    });
    if (!loginRes.ok) return { error: 'login_failed', satellites: [], sdaEstimate: 0 };
    const cookies = loginRes.headers.get('set-cookie') || '';

    const headers = { 'User-Agent': 'ORBIT/1.0', Cookie: cookies };

    // US payloads launched recently
    const catalogRes = await fetch(
      `${BASE}/basicspacedata/query/class/gp/OBJECT_TYPE/PAYLOAD/COUNTRY_CODE/US/orderby/LAUNCH_DATE%20desc/limit/100/format/json`,
      { headers }
    );
    if (!catalogRes.ok) {
      if (catalogRes.status === 401) return { error: 'session_expired', satellites: [], sdaEstimate: 0 };
      return { error: `HTTP ${catalogRes.status}`, satellites: [], sdaEstimate: 0 };
    }

    const catalog = await catalogRes.json();
    const satellites = Array.isArray(catalog) ? catalog : [];

    // SDA estimate: US LEO polar payloads launched 2019+, altitude 950-1200km
    const sdaEstimate = satellites.filter(s => {
      const launchYear = parseInt((s.LAUNCH_DATE || '').slice(0, 4));
      const alt = (parseFloat(s.APOAPSIS || 0) + parseFloat(s.PERIAPSIS || 0)) / 2;
      const inc = parseFloat(s.INCLINATION || 0);
      return launchYear >= 2019 && alt >= 950 && alt <= 1200 && inc >= 85 && inc <= 98;
    }).length;

    return {
      satellites: satellites.slice(0, 50).map(s => ({
        name: s.OBJECT_NAME || '',
        noradId: s.NORAD_CAT_ID || '',
        launchDate: s.LAUNCH_DATE || '',
        altitude: Math.round((parseFloat(s.APOAPSIS || 0) + parseFloat(s.PERIAPSIS || 0)) / 2),
        inclination: parseFloat(s.INCLINATION || 0),
        country: s.COUNTRY_CODE || '',
      })),
      sdaEstimate,
      source: 'space-track.org',
    };
  } catch (err) {
    return { error: err.message, satellites: [], sdaEstimate: 0 };
  }
}
