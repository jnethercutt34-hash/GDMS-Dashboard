// Environment loader — reads .env file from project root
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..', '..');

let _cache = null;

export function loadEnv() {
  if (_cache) return _cache;
  _cache = { ...process.env };
  try {
    const raw = readFileSync(join(ROOT, '.env'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!_cache[key]) _cache[key] = val; // env vars take precedence
    }
  } catch {
    // .env not present — use process.env only
  }
  return _cache;
}
