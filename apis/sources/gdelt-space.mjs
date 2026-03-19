// GDELT — Global news events, space/defense queries
import { safeFetch } from '../utils/fetch.mjs';

const BASE = 'https://api.gdeltproject.org/api/v2/doc/doc';
const QUERY = 'space satellite defense SDA OR "launch vehicle" OR "space force"';

export async function fetchGdeltSpace() {
  const params = new URLSearchParams({
    query: QUERY,
    mode: 'artlist',
    maxrecords: '25',
    format: 'json',
    timespan: '24h',
  });

  const data = await safeFetch(`${BASE}?${params}`);
  if (data?.error) return { error: data.error, articles: [] };

  const articles = (data?.articles || []).map(a => ({
    title: a.title || '',
    url: a.url || '',
    domain: a.domain || '',
    date: a.seendate || '',
    language: a.language || 'en',
    source: 'gdelt',
    color: '#5AC8FA',
  })).filter(a => a.title && a.url);

  return { articles, source: 'gdeltproject.org' };
}
