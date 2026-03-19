// Safe fetch with timeout, retry, and date helpers
export async function safeFetch(url, opts = {}) {
  const { timeout = 20000, retries = 1, headers = {}, ...rest } = opts;
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'ORBIT/1.0', ...headers },
        ...rest,
      });
      clearTimeout(timer);
      if (!res.ok) return { error: `HTTP ${res.status}`, status: res.status };
      const text = await res.text();
      if (!text || !text.trim()) return { error: 'empty_response' };
      try { return JSON.parse(text); } catch { return { error: 'invalid_json', raw: text.slice(0, 200) }; }
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) await sleep(1000 * (attempt + 1));
    }
  }
  return { error: lastErr?.name === 'AbortError' ? 'timeout' : (lastErr?.message || 'fetch_failed') };
}

export async function safeFetchText(url, opts = {}) {
  const { timeout = 20000, headers = {} } = opts;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'ORBIT/1.0', ...headers },
    });
    clearTimeout(timer);
    if (!res.ok) return { error: `HTTP ${res.status}` };
    return { text: await res.text() };
  } catch (err) {
    clearTimeout(timer);
    return { error: err?.name === 'AbortError' ? 'timeout' : (err?.message || 'fetch_failed') };
  }
}

export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
