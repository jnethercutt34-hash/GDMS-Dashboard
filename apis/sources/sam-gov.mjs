// SAM.gov — Federal procurement notices + contract awards
// Requires SAM_GOV_API_KEY (free, register at sam.gov — activates 24-48h)
import { safeFetch } from '../utils/fetch.mjs';
import { loadEnv } from '../utils/env.mjs';

const BASE = 'https://api.sam.gov/opportunities/v2/search';
const SPACE_KEYWORDS = 'satellite,space,SDA,orbital,launch+vehicle,spacecraft,USSF';
const SPACE_DEPTS = 'NASA,Air+Force,Space+Development+Agency,DARPA,NRO';
const SPACE_NAICS = '336414,517410,541715';

export async function fetchSamGov() {
  const env = loadEnv();
  const key = env.SAM_GOV_API_KEY;
  if (!key) return { error: 'no_api_key', awards: [], notices: [] };

  const [awardsRes, noticesRes] = await Promise.allSettled([
    safeFetch(`${BASE}?api_key=${key}&limit=25&ptype=a&deptname=${SPACE_DEPTS}&keywords=${SPACE_KEYWORDS}`),
    safeFetch(`${BASE}?api_key=${key}&limit=25&ptype=o,k&deptname=${SPACE_DEPTS}&keywords=${SPACE_KEYWORDS}`),
  ]);

  const awards = awardsRes.status === 'fulfilled' && !awardsRes.value?.error
    ? (awardsRes.value?.opportunitiesData || []).map(normalizeOpportunity)
    : [];
  const notices = noticesRes.status === 'fulfilled' && !noticesRes.value?.error
    ? (noticesRes.value?.opportunitiesData || []).map(normalizeOpportunity)
    : [];

  return { awards, notices, source: 'sam.gov' };
}

function normalizeOpportunity(o) {
  return {
    id: o.noticeId || o.solicitationNumber || '',
    title: o.title || '',
    vendor: o.awardee?.name || '',
    amount: parseFloat(o.award?.amount || 0),
    agency: o.fullParentPathName || o.organizationHierarchy?.[0]?.name || '',
    description: (o.description || '').slice(0, 300),
    date: o.postedDate || o.responseDeadLine || '',
    closeDate: o.responseDeadLine || '',
    url: `https://sam.gov/opp/${o.noticeId}/view`,
  };
}
