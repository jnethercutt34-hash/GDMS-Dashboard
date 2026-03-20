// USASpending — Federal contract spending history (no auth required)
import { safeFetch, daysAgo } from '../utils/fetch.mjs';

const BASE = 'https://api.usaspending.gov/api/v2';
const KEYWORDS = ['satellite', 'space', 'SDA', 'orbital', 'launch vehicle', 'spacecraft', 'USSF'];

export async function fetchUsaSpending() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(`${BASE}/search/spending_by_award/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ORBIT/1.0' },
      body: JSON.stringify({
        filters: {
          keywords: KEYWORDS,
          agencies: [
            { type: 'awarding', tier: 'toptier', name: 'National Aeronautics and Space Administration' },
            { type: 'awarding', tier: 'toptier', name: 'Department of Defense' },
          ],
          time_period: [{ start_date: daysAgo(30), end_date: daysAgo(0) }],
          award_type_codes: ['A', 'B', 'C', 'D'],
        },
        fields: ['Award ID', 'Recipient Name', 'Award Amount', 'Description', 'Awarding Agency', 'Awarding Sub Agency', 'Start Date'],
        limit: 25,
        sort: 'Award Amount',
        order: 'desc',
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { error: `HTTP ${res.status}`, awards: [] };
    const data = await res.json();
    const awards = (data?.results || []).map(a => {
      const id = a['Award ID'] || '';
      return {
        id,
        vendor: a['Recipient Name'] || '',
        amount: parseFloat(a['Award Amount'] || 0),
        agency: a['Awarding Agency'] || '',
        subAgency: a['Awarding Sub Agency'] || '',
        description: (a['Description'] || '').slice(0, 300),
        date: a['Start Date'] || '',
        url: id ? `https://www.usaspending.gov/award/${id}` : null,
        source: 'usaspending',
      };
    });
    return { awards, source: 'usaspending.gov' };
  } catch (err) {
    return { error: err.message, awards: [] };
  }
}
