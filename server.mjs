// ORBIT Server — sweep cycle, SSE, REST API
import express from 'express';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import { fullBriefing } from './apis/briefing.mjs';
import { synthesize } from './dashboard/inject.mjs';
import { computeDelta } from './lib/delta/index.mjs';
import { MemoryManager } from './lib/delta/memory.mjs';
import { createLLMProvider } from './lib/llm/index.mjs';
import { generateDigest } from './lib/llm/digest.mjs';
import { TelegramBot } from './lib/alerts/telegram.mjs';
import { DiscordBot } from './lib/alerts/discord.mjs';
import { config } from './orbit.config.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, 'dashboard', 'public');
const RUNS_DIR   = join(__dirname, 'runs');

const app = express();
const memory = new MemoryManager();
const telegram = new TelegramBot();
const discord  = new DiscordBot();
const llmProviderPromise = createLLMProvider();

let _currentData = null;
let _sseClients  = new Set();
let _sweepRunning = false;
let _startTime   = Date.now();
let _lastSweep   = null;
let _nextSweep   = null;

// ── SSE ──────────────────────────────────────────────────────────────────────

app.get('/events', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  _sseClients.add(res);
  req.on('close', () => _sseClients.delete(res));
  if (_currentData) res.write(`data: ${JSON.stringify({ type: 'update', data: _currentData })}\n\n`);
});

function broadcast(data) {
  const payload = `data: ${JSON.stringify({ type: 'update', data })}\n\n`;
  for (const client of _sseClients) {
    try { client.write(payload); } catch { _sseClients.delete(client); }
  }
}

// ── Routes ───────────────────────────────────────────────────────────────────

app.get('/', (req, res) => {
  const htmlPath = join(PUBLIC_DIR, 'orbit.html');
  if (existsSync(htmlPath)) res.sendFile(htmlPath);
  else res.send('<h1>ORBIT starting...</h1><p>First sweep in progress. Refresh in 60s.</p>');
});

app.get('/api/data', (req, res) => {
  if (_currentData) res.json(_currentData);
  else res.status(503).json({ error: 'sweep_pending' });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.round((Date.now() - _startTime) / 1000),
    lastSweep: _lastSweep,
    nextSweep: _nextSweep,
    sourcesOk: _currentData?.meta?.sourcesOk ?? null,
    clients: _sseClients.size,
    version: '1.0.0',
  });
});

// ── Sweep ─────────────────────────────────────────────────────────────────────

async function runSweep() {
  if (_sweepRunning) { console.log('[ORBIT] Sweep already running, skipping'); return; }
  _sweepRunning = true;

  try {
    const raw        = await fullBriefing();
    const synthesized = synthesize(raw);
    const previous   = memory.getPrevious();
    const isFirst    = memory.isFirstRun();

    memory.addRun(synthesized);
    const delta = computeDelta(synthesized, previous, isFirst);
    synthesized.delta = delta;

    // LLM digest (optional)
    const digest = await generateDigest(llmProviderPromise, synthesized).catch(() => null);
    if (digest) synthesized.digest = digest;

    _currentData = synthesized;
    _lastSweep   = new Date().toISOString();
    _nextSweep   = new Date(Date.now() + config.sweepIntervalMs).toISOString();

    broadcast(synthesized);

    // Alerts
    await telegram.evaluateAndAlert(delta, synthesized, memory).catch(e => console.warn('[SED] Telegram alert error:', e.message));

    console.log(`[SED] Broadcast complete — ${_sseClients.size} client(s) connected`);
  } catch (err) {
    console.error('[ORBIT] Sweep error:', err.message);
  } finally {
    _sweepRunning = false;
  }
}

// ── Bot Commands ──────────────────────────────────────────────────────────────

async function handleBotCommand(cmd, chatId) {
  const d = _currentData;
  if (cmd === '/status') {
    await telegram.send(`Uptime: ${Math.round((Date.now() - _startTime) / 60000)}m\nLast sweep: ${_lastSweep || 'pending'}\nSources: ${d?.meta?.sourcesOk ?? '?'}/${d?.meta?.sourcesQueried ?? 14} OK`, 'ROUTINE');
  } else if (cmd === '/sweep') {
    await telegram.send('Manual sweep triggered.', 'ROUTINE');
    runSweep();
  } else if (cmd === '/brief' && d) {
    const lines = [
      `Direction: ${d.delta?.summary?.direction || 'unknown'}`,
      `Contracts: ${d.contracts?.awards?.length || 0} awards, $${((d.contracts?.totalValue || 0) / 1e6).toFixed(0)}M`,
      `Launches: ${d.launches?.upcoming?.length || 0} upcoming`,
      `Kp: ${d.spaceWeather?.kpIndex || 0} (${d.spaceWeather?.kpLabel || '?'})`,
    ];
    await telegram.send(lines.join('\n'), 'ROUTINE');
  } else if (cmd === '/help') {
    await telegram.send('/status /sweep /brief /help', 'ROUTINE');
  }
}

// ── Startup ───────────────────────────────────────────────────────────────────

const server = app.listen(config.port, () => {
  console.log(`\n  ORBIT v1.0  →  http://localhost:${config.port}\n`);

  // First sweep immediately
  runSweep();

  // Recurring sweep
  setInterval(runSweep, config.sweepIntervalMs);

  // Telegram polling
  if (telegram.enabled) {
    setInterval(() => telegram.pollCommands(handleBotCommand), 5000);
    console.log('  Telegram alerts: enabled');
  }

  // SSE heartbeat
  setInterval(() => {
    for (const client of _sseClients) {
      try { client.write(':heartbeat\n\n'); } catch { _sseClients.delete(client); }
    }
  }, 30000);
});
