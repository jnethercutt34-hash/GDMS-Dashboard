// Space & Defense News — 8 RSS feeds aggregated
import { safeFetchText } from '../utils/fetch.mjs';

const FEEDS = [
  { name: 'SpaceNews',    url: 'https://spacenews.com/feed/',                                                                  color: '#00C8FF' },
  { name: 'DefenseNews',  url: 'https://www.defensenews.com/arc/outboundfeeds/rss/',                                           color: '#FF3B30' },
  { name: 'C4ISRNET',     url: 'https://www.c4isrnet.com/arc/outboundfeeds/rss/',                                              color: '#FF9500' },
  { name: 'NASA',         url: 'https://www.nasa.gov/news-release/feed/',                                                      color: '#0A84FF' },
  { name: 'DARPA',        url: 'https://www.darpa.mil/rss/news.xml',                                                           color: '#BF5AF2' },
  { name: 'SpaceForce',   url: 'https://www.spaceforce.mil/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=1060',         color: '#FFB800' },
  { name: 'AvWeek',       url: 'https://aviationweek.com/rss',                                                                 color: '#8E8E93' },
  { name: 'SpaceReview',  url: 'https://www.thespacereview.com/rss.xml',                                                       color: '#30D158' },
];

export async function fetchSpaceNews() {
  const results = await Promise.allSettled(
    FEEDS.map(feed => fetchRSS(feed))
  );

  const items = [];
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value?.items) items.push(...r.value.items);
  }

  items.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return { items: items.slice(0, 60), source: 'rss_aggregated' };
}

async function fetchRSS(feed) {
  const res = await safeFetchText(feed.url);
  if (res.error || !res.text) return { items: [] };

  // Canary check — must look like XML
  if (!res.text.trim().startsWith('<')) return { items: [], error: 'not_xml' };

  try {
    const items = [];
    const itemBlocks = res.text.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
    for (const block of itemBlocks.slice(0, 15)) {
      const title = extractTag(block, 'title');
      const link  = extractTag(block, 'link');
      const date  = extractTag(block, 'pubDate') || extractTag(block, 'dc:date');
      if (title && link) {
        items.push({
          title: sanitizeText(title),
          url: link.trim(),
          date: date ? new Date(date).toISOString() : null,
          source: feed.name,
          color: feed.color,
          domain: categorizeDomain(title),
        });
      }
    }
    return { items };
  } catch {
    return { items: [] };
  }
}

function extractTag(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}[^>]*>(?:<\\!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i'));
  return m ? m[1].trim() : null;
}

function sanitizeText(t) {
  return t.replace(/<[^>]+>/g, '').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#\d+;/g,'').trim();
}

function categorizeDomain(title) {
  const t = title.toLowerCase();
  if (/launch|rocket|falcon|starship|atlas|vulcan|electron/.test(t)) return 'launches';
  if (/contract|award|billion|million|procurement|bid/.test(t)) return 'contracts';
  if (/ai|artificial intelligence|autonomous|machine learning|quantum/.test(t)) return 'ai';
  if (/satellite|constellation|gps|sda|starlink|orbit/.test(t)) return 'satellites';
  return 'general';
}
