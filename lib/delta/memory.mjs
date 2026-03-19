// Memory Manager — hot/cold sweep persistence with crash safety
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RUNS_DIR = join(__dirname, '..', '..', 'runs', 'memory');
const HOT_FILE = join(RUNS_DIR, 'hot.json');
const HOT_BAK  = join(RUNS_DIR, 'hot.bak.json');
const HOT_TMP  = join(RUNS_DIR, 'hot.tmp.json');
const COLD_DIR = join(RUNS_DIR, 'cold');
const HOT_MAX  = 3;

export class MemoryManager {
  constructor() {
    mkdirSync(RUNS_DIR, { recursive: true });
    mkdirSync(COLD_DIR, { recursive: true });
    this._hot = this._loadHot();
    this._alertCooldowns = {};
  }

  _loadHot() {
    for (const f of [HOT_FILE, HOT_BAK]) {
      try {
        if (existsSync(f)) return JSON.parse(readFileSync(f, 'utf8'));
      } catch { /* corrupt, try backup */ }
    }
    return [];
  }

  _saveHot() {
    const data = JSON.stringify(this._hot, null, 2);
    writeFileSync(HOT_TMP, data);
    if (existsSync(HOT_FILE)) renameSync(HOT_FILE, HOT_BAK);
    renameSync(HOT_TMP, HOT_FILE);
  }

  addRun(synthesized) {
    const compact = {
      ts: synthesized.meta?.timestamp || new Date().toISOString(),
      stocks: synthesized.stocks,
      contracts: { totalValue: synthesized.contracts?.totalValue, awardsCount: synthesized.contracts?.awards?.length },
      launches: { upcomingCount: synthesized.launches?.upcoming?.length },
      spaceWeather: synthesized.spaceWeather,
      news: { count: synthesized.news?.length || 0 },
      meta: synthesized.meta,
    };

    this._hot.push(compact);
    if (this._hot.length > HOT_MAX) {
      const archived = this._hot.splice(0, this._hot.length - HOT_MAX);
      this._archiveCold(archived);
    }
    this._saveHot();
    return compact;
  }

  getPrevious() {
    return this._hot.length >= 2 ? this._hot[this._hot.length - 2] : null;
  }

  getCurrent() {
    return this._hot.length >= 1 ? this._hot[this._hot.length - 1] : null;
  }

  isFirstRun() {
    return this._hot.length <= 1;
  }

  canAlert(key, cooldownMs) {
    const last = this._alertCooldowns[key] || 0;
    if (Date.now() - last >= cooldownMs) {
      this._alertCooldowns[key] = Date.now();
      return true;
    }
    return false;
  }

  _archiveCold(runs) {
    const date = new Date().toISOString().slice(0, 10);
    const coldFile = join(COLD_DIR, `${date}.json`);
    let existing = [];
    try { if (existsSync(coldFile)) existing = JSON.parse(readFileSync(coldFile, 'utf8')); } catch { /* ok */ }
    writeFileSync(coldFile, JSON.stringify([...existing, ...runs], null, 2));
  }
}
