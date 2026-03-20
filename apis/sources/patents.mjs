// Patent & R&D Activity — OpenAlex (open research API, no key required)
// Tracks recent publications as a proxy for space/defense innovation activity
import { safeFetch } from '../utils/fetch.mjs';

const BASE = 'https://api.openalex.org/works';
const HEADERS = { 'User-Agent': 'ORBIT/1.0 (research use; contact: orbit@example.com)' };
const SINCE = recentDate(90); // 90-day window

const DOMAINS = {
  ai_defense:    'AI+autonomous+system+defense+neural+network',
  satellite_tech:'satellite+constellation+orbit+transponder',
  propulsion:    'rocket+propulsion+thruster+ion+drive+electric',
  space_isr:     'space+reconnaissance+imagery+ISR+synthetic+aperture+radar',
  hypersonic:    'hypersonic+boost+glide+vehicle+missile',
  quantum_comms: 'quantum+entanglement+key+distribution+QKD',
};

function recentDate(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function openalex(query) {
  const params = new URLSearchParams({
    search: query.replace(/\+/g, ' '),
    filter: `from_publication_date:${SINCE},type:article`,
    sort: 'publication_date:desc',
    'per-page': '15',
    select: 'id,title,publication_date,primary_location,authorships',
  });
  return `${BASE}?${params}`;
}

export async function fetchPatents() {
  const results = await Promise.allSettled(
    Object.entries(DOMAINS).map(([domain, query]) =>
      safeFetch(openalex(query), { headers: HEADERS })
        .then(data => ({ domain, data }))
    )
  );

  const byDomain = {};
  const recentFilings = [];

  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    const { domain, data } = r.value;
    const items = Array.isArray(data?.results) ? data.results : [];
    const papers = items.map(w => ({
      id: w.id?.replace('https://openalex.org/', '') || '',
      title: w.title || '',
      date: w.publication_date || '',
      assignee: w.authorships?.[0]?.author?.display_name || '',
      source: w.primary_location?.source?.display_name || '',
    })).filter(p => p.id && p.title);
    byDomain[domain] = papers;
    recentFilings.push(...papers);
  }

  recentFilings.sort((a, b) => b.date.localeCompare(a.date));

  return { byDomain, recentFilings: recentFilings.slice(0, 40), source: 'openalex.org' };
}
