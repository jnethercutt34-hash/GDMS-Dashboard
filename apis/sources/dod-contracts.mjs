// DoD Contracts — defense.gov daily award summaries
import { safeFetchText } from '../utils/fetch.mjs';

const URL = 'https://www.defense.gov/News/Contracts/';
const CANARY = 'CONTRACT';
const SPACE_KEYWORDS = /satellite|space|launch|SDA|orbital|spacecraft|missile defense|radar|hypersonic/i;

export async function fetchDodContracts() {
  const res = await safeFetchText(URL);
  if (res.error) return { error: res.error, awards: [] };
  if (!res.text?.includes(CANARY)) return { error: 'page_structure_changed', awards: [], stale: true };

  try {
    const awards = [];
    // Parse contract blocks — defense.gov wraps each in a <p> with dollar amount pattern
    const blocks = res.text.match(/<p[^>]*>[\s\S]*?\$[\d,.]+\s*(?:million|billion)?[\s\S]*?<\/p>/gi) || [];

    for (const block of blocks) {
      const text = block.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!SPACE_KEYWORDS.test(text)) continue;

      const amountMatch = text.match(/\$([0-9,]+(?:\.\d+)?)\s*(million|billion)?/i);
      const amount = amountMatch
        ? parseFloat(amountMatch[1].replace(/,/g, '')) * (amountMatch[2]?.toLowerCase() === 'billion' ? 1e9 : 1e6)
        : 0;

      awards.push({
        description: text.slice(0, 400),
        amount,
        source: 'defense.gov',
        date: new Date().toISOString().slice(0, 10),
      });
    }

    return { awards, source: 'defense.gov' };
  } catch (err) {
    return { error: err.message, awards: [] };
  }
}
