import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const QUOTA_FILE = join(ROOT, 'runs', 'gemini-quota.json');

// Free tier: 1,500 req/day, 15 req/min — guard at 1,400/day and 14/min
const DAILY_LIMIT = 1400;
const PER_MINUTE_LIMIT = 14;

function loadQuota() {
  try {
    return JSON.parse(readFileSync(QUOTA_FILE, 'utf8'));
  } catch {
    return { date: '', dailyCount: 0, minuteCount: 0, minuteWindowStart: 0 };
  }
}

function saveQuota(q) {
  try {
    mkdirSync(join(ROOT, 'runs'), { recursive: true });
    writeFileSync(QUOTA_FILE, JSON.stringify(q), 'utf8');
  } catch { /* non-fatal */ }
}

function checkAndIncrement() {
  const q = loadQuota();
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();

  // Reset daily counter on new day
  if (q.date !== today) {
    q.date = today;
    q.dailyCount = 0;
  }

  // Reset per-minute window
  if (now - q.minuteWindowStart > 60000) {
    q.minuteWindowStart = now;
    q.minuteCount = 0;
  }

  if (q.dailyCount >= DAILY_LIMIT) {
    return { allowed: false, reason: `Daily quota reached (${DAILY_LIMIT} req/day free tier limit)` };
  }
  if (q.minuteCount >= PER_MINUTE_LIMIT) {
    return { allowed: false, reason: `Per-minute quota reached (${PER_MINUTE_LIMIT} req/min free tier limit)` };
  }

  q.dailyCount++;
  q.minuteCount++;
  saveQuota(q);
  return { allowed: true, dailyCount: q.dailyCount };
}

export class GeminiProvider {
  constructor(apiKey, model = 'gemini-2.5-flash') { this.apiKey = apiKey; this.model = model; }

  async complete(systemPrompt, userPrompt) {
    const check = checkAndIncrement();
    if (!check.allowed) {
      console.warn(`[Gemini] Blocked by quota guard: ${check.reason}`);
      return null;
    }

    console.log(`[Gemini] Request #${check.dailyCount}/${DAILY_LIMIT} today`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    let res;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'SED/1.0' },
        body: JSON.stringify({ contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }] }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return (text && text.length > 50) ? text : null;
  }
}
