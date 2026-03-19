// arXiv — AI/aerospace research papers (no API key needed)
import { safeFetchText } from '../utils/fetch.mjs';

const QUERIES = [
  { q: 'cat:cs.AI+AND+(space+OR+satellite+OR+defense+OR+autonomous)', label: 'AI & Autonomy' },
  { q: 'cat:cs.RO+AND+(space+OR+satellite+OR+defense)',               label: 'Robotics & Space' },
  { q: '(cat:astro-ph.IM+OR+cat:eess.SP)+AND+(satellite+OR+SDA+OR+hypersonic)', label: 'Space Systems' },
];

const BASE = 'https://export.arxiv.org/api/query';

export async function fetchArxiv() {
  const results = await Promise.allSettled(
    QUERIES.map(({ q, label }) =>
      safeFetchText(`${BASE}?search_query=${q}&start=0&max_results=15&sortBy=submittedDate&sortOrder=descending`)
        .then(res => ({ label, text: res.text, error: res.error }))
    )
  );

  const papers = [];
  for (const r of results) {
    if (r.status !== 'fulfilled' || r.value?.error) continue;
    const parsed = parseAtom(r.value.text || '', r.value.label);
    papers.push(...parsed);
  }

  papers.sort((a, b) => b.submitted.localeCompare(a.submitted));

  return { papers: papers.slice(0, 30), source: 'arxiv.org' };
}

function parseAtom(xml, label) {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  return entries.map(e => ({
    id: extractTag(e, 'id')?.split('/').pop() || '',
    title: sanitize(extractTag(e, 'title') || ''),
    authors: (e.match(/<author>[\s\S]*?<name>(.*?)<\/name>/g) || [])
      .slice(0, 3).map(a => a.replace(/<[^>]+>/g, '').trim()),
    submitted: extractTag(e, 'published')?.slice(0, 10) || '',
    abstract: sanitize((extractTag(e, 'summary') || '').slice(0, 300)),
    url: extractTag(e, 'id') || '',
    category: label,
    isDarpaAffiliated: /DARPA|Lockheed|Northrop|Boeing|JPL|MIT Lincoln|AFRL/i.test(e),
  }));
}

function extractTag(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1].trim() : null;
}

function sanitize(t) {
  return t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}
