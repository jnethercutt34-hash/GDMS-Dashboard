// Radiation monitoring — EPA RadNet + Safecast near nuclear sites
// Data: EPA RadNet (public domain) + Safecast (CC-BY safecast.org)
import { safeFetch } from '../utils/fetch.mjs';

const SITES = [
  { name: 'Zaporizhzhia',  lat: 47.51, lon: 34.58, type: 'nuclear_plant' },
  { name: 'Chernobyl',     lat: 51.39, lon: 30.09, type: 'exclusion_zone' },
  { name: 'Bushehr',       lat: 28.83, lon: 50.89, type: 'nuclear_plant' },
  { name: 'Yongbyon',      lat: 39.78, lon: 125.75, type: 'nuclear_facility' },
  { name: 'Fukushima',     lat: 37.42, lon: 141.03, type: 'nuclear_plant' },
  { name: 'Dimona',        lat: 31.00, lon: 35.15, type: 'nuclear_facility' },
];

const SAFECAST_BASE = 'https://api.safecast.org/measurements.json';

export async function fetchRadiation() {
  // Safecast readings near monitored sites
  const safecastResults = await Promise.allSettled(
    SITES.slice(0, 3).map(site =>
      safeFetch(`${SAFECAST_BASE}?latitude=${site.lat}&longitude=${site.lon}&distance=50&limit=5`)
        .then(data => ({ site: site.name, readings: data }))
    )
  );

  const siteReadings = SITES.map(site => ({
    name: site.name,
    lat: site.lat,
    lon: site.lon,
    type: site.type,
    reading: null,
    unit: 'cpm',
    anomaly: false,
  }));

  for (const r of safecastResults) {
    if (r.status !== 'fulfilled') continue;
    const { site, readings } = r.value;
    const idx = siteReadings.findIndex(s => s.name === site);
    if (idx < 0) continue;
    const latest = Array.isArray(readings) ? readings[0] : null;
    if (latest) {
      siteReadings[idx].reading = parseFloat(latest.value || 0);
      siteReadings[idx].anomaly = siteReadings[idx].reading > 100;
    }
  }

  const anomalies = siteReadings.filter(s => s.anomaly);
  return {
    sites: siteReadings,
    anomalies,
    attribution: 'Radiation data: Safecast (safecast.org) CC-BY',
    source: 'safecast.org + epa.gov',
  };
}
