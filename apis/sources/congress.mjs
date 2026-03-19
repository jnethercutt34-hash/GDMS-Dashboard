// Congress.gov — NDAA, Space Force budget, defense authorization bills
import { safeFetch, daysAgo } from '../utils/fetch.mjs';
import { loadEnv } from '../utils/env.mjs';

const BASE = 'https://api.congress.gov/v3';

export async function fetchCongress() {
  const env = loadEnv();
  const key = env.CONGRESS_API_KEY;
  if (!key) return { error: 'no_api_key', bills: [], summaries: [] };

  const [sfBills, ndaaBills, summaries] = await Promise.allSettled([
    safeFetch(`${BASE}/bill?api_key=${key}&format=json&limit=20&congress=119&type=s&query=space+force+authorization`),
    safeFetch(`${BASE}/bill?api_key=${key}&format=json&limit=20&congress=119&type=hr&query=national+defense+authorization`),
    safeFetch(`${BASE}/summaries?api_key=${key}&format=json&limit=10&fromDateTime=${daysAgo(30)}T00:00:00Z`),
  ]);

  const bills = [
    ...(sfBills.value?.bills || []),
    ...(ndaaBills.value?.bills || []),
  ].map(b => ({
    number: b.number || '',
    title: b.title || '',
    type: b.type || '',
    congress: b.congress || '',
    latestAction: b.latestAction?.text || '',
    latestActionDate: b.latestAction?.actionDate || '',
    url: b.url || '',
    signal: isSignificantAction(b.latestAction?.text || ''),
  }));

  return { bills, source: 'api.congress.gov' };
}

function isSignificantAction(action) {
  return /passed|signed|enrolled|committee|floor vote/i.test(action);
}
