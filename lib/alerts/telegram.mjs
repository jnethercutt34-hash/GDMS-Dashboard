// Telegram alerts — FLASH/PRIORITY/ROUTINE tiers
import { loadEnv } from '../../apis/utils/env.mjs';

const BASE = 'https://api.telegram.org';
let _lastCommandOffset = 0;

export class TelegramBot {
  constructor() {
    const env = loadEnv();
    this.token = env.TELEGRAM_BOT_TOKEN;
    this.chatId = env.TELEGRAM_CHAT_ID;
    this.enabled = !!(this.token && this.chatId);
  }

  async send(text, tier = 'ROUTINE') {
    if (!this.enabled) return;
    const prefix = tier === 'FLASH' ? '🔴 FLASH' : tier === 'PRIORITY' ? '🟡 PRIORITY' : '🔵 ROUTINE';
    try {
      await fetch(`${BASE}/bot${this.token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'ORBIT/1.0' },
        body: JSON.stringify({ chat_id: this.chatId, text: `${prefix}\n${text}`, parse_mode: 'Markdown' }),
      });
    } catch { /* non-fatal */ }
  }

  async pollCommands(handler) {
    if (!this.enabled) return;
    try {
      const res = await fetch(`${BASE}/bot${this.token}/getUpdates?offset=${_lastCommandOffset + 1}&timeout=1`, { headers: { 'User-Agent': 'ORBIT/1.0' } });
      if (!res.ok) return;
      const data = await res.json();
      for (const update of (data?.result || [])) {
        _lastCommandOffset = update.update_id;
        const text = update.message?.text || '';
        if (text.startsWith('/')) await handler(text.trim(), update.message?.chat?.id);
      }
    } catch { /* non-fatal */ }
  }

  async evaluateAndAlert(delta, synthesized, memory) {
    if (!this.enabled || !delta || delta.firstRun) return;
    const { summary, signals } = delta;

    if (summary.criticalChanges >= 5) {
      if (memory.canAlert('flash_critical', 5 * 60 * 1000)) {
        await this.send(`${summary.criticalChanges} critical signals detected. Direction: ${summary.direction}`, 'FLASH');
      }
    } else if (summary.criticalChanges >= 2 || (synthesized.spaceWeather?.kpIndex >= 5)) {
      if (memory.canAlert('priority_changes', 30 * 60 * 1000)) {
        const kpNote = synthesized.spaceWeather?.kpIndex >= 5 ? `\nKp=${synthesized.spaceWeather.kpIndex} (${synthesized.spaceWeather.kpLabel})` : '';
        await this.send(`${summary.totalChanges} changes detected.${kpNote}`, 'PRIORITY');
      }
    } else if (summary.totalChanges > 0) {
      if (memory.canAlert('routine_changes', 60 * 60 * 1000)) {
        await this.send(`${summary.totalChanges} changes. Direction: ${summary.direction}`, 'ROUTINE');
      }
    }
  }
}
