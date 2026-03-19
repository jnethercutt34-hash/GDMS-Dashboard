// USPTO PatentsView — space/defense/AI patent filings
import { safeFetch, daysAgo } from '../utils/fetch.mjs';

const BASE = 'https://api.patentsview.org/patents/query';
const FIELDS = JSON.stringify(['patent_number','patent_title','patent_date','assignee_organization']);
const SORT = JSON.stringify([{'patent_date':'desc'}]);
const OPTS = JSON.stringify({'per_page':25});

const DOMAINS = {
  ai_defense:    { query: 'AI defense autonomous neural', keywords: ['artificial intelligence','autonomous','neural network'] },
  satellite_tech:{ query: 'satellite transponder orbit constellation', keywords: ['satellite','transponder','constellation'] },
  propulsion:    { query: 'rocket propulsion thruster ion drive', keywords: ['propulsion','thruster','rocket'] },
  space_isr:     { query: 'reconnaissance imagery ISR SAR', keywords: ['reconnaissance','imagery','ISR'] },
  hypersonic:    { query: 'hypersonic boost glide vehicle', keywords: ['hypersonic','boost-glide'] },
  quantum_comms: { query: 'quantum entanglement key distribution', keywords: ['quantum','entanglement','QKD'] },
};

export async function fetchPatents() {
  const since = daysAgo(90);
  const results = await Promise.allSettled(
    Object.entries(DOMAINS).map(([domain, cfg]) => {
      const q = encodeURIComponent(JSON.stringify({
        _and: [
          { _text_phrase: { patent_abstract: cfg.keywords[0] } },
          { _gte: { patent_date: since } },
        ],
      }));
      return safeFetch(`${BASE}?q=${q}&f=${encodeURIComponent(FIELDS)}&s=${encodeURIComponent(SORT)}&o=${encodeURIComponent(OPTS)}`)
        .then(data => ({ domain, patents: data?.patents || [] }));
    })
  );

  const byDomain = {};
  const recentFilings = [];

  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    const { domain, patents } = r.value;
    byDomain[domain] = patents.map(p => ({
      id: p.patent_number,
      title: p.patent_title || '',
      date: p.patent_date || '',
      assignee: p.assignees?.[0]?.assignee_organization || '',
    }));
    recentFilings.push(...byDomain[domain]);
  }

  recentFilings.sort((a, b) => b.date.localeCompare(a.date));

  return { byDomain, recentFilings: recentFilings.slice(0, 30), source: 'patentsview.org' };
}
