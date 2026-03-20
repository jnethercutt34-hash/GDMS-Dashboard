// NOAA SWPC — Space weather: Kp index, solar flares, CMEs
import { safeFetch } from '../utils/fetch.mjs';

const SWPC = 'https://services.swpc.noaa.gov';

export async function fetchSpaceWeather() {
  const [alerts, kp, wind] = await Promise.allSettled([
    safeFetch(`${SWPC}/products/alerts.json`),
    safeFetch(`${SWPC}/json/planetary_k_index_1m.json`),
    safeFetch(`${SWPC}/products/solar-wind/plasma-5-minute.json`),
  ]);

  // Kp index — latest value
  const kpData = kp.status === 'fulfilled' && Array.isArray(kp.value)
    ? kp.value : [];
  const latestKp = kpData.length
    ? parseFloat(kpData[kpData.length - 1]?.[1] || 0)
    : 0;

  // Solar wind speed
  const windData = wind.status === 'fulfilled' && Array.isArray(wind.value)
    ? wind.value : [];
  const latestWind = windData.length
    ? parseFloat(windData[windData.length - 1]?.[2] || 0) // index 2 = speed km/s in plasma-5-minute
    : 0;

  // Active alerts
  const activeAlerts = alerts.status === 'fulfilled' && Array.isArray(alerts.value)
    ? alerts.value.filter(a => a.productId && !a.issueTime?.includes('CANCEL')).slice(0, 10)
    : [];

  const kpLabel = kpToLabel(latestKp);
  const activeFlares = activeAlerts.filter(a => /flare|FLARE/i.test(a.message || ''));
  const stormLevel = Math.min(Math.floor(latestKp / 2), 5);

  return {
    kpIndex: latestKp,
    kpLabel,
    solarWindSpeed: latestWind,
    alerts: activeAlerts,
    activeFlares,
    stormLevel,
    source: 'swpc.noaa.gov',
  };
}

function kpToLabel(kp) {
  if (kp <= 3) return 'QUIET';
  if (kp <= 4) return 'UNSETTLED';
  if (kp <= 5) return 'ACTIVE';
  if (kp <= 6) return 'MINOR STORM';
  if (kp <= 7) return 'MODERATE STORM';
  if (kp <= 8) return 'STRONG STORM';
  return 'EXTREME STORM';
}
