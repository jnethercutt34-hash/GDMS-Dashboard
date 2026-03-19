// Discord alerts — mirrors Telegram tiers
import { loadEnv } from '../../apis/utils/env.mjs';

export class DiscordBot {
  constructor() {
    const env = loadEnv();
    this.token = env.DISCORD_BOT_TOKEN;
    this.channelId = env.DISCORD_CHANNEL_ID;
    this.enabled = !!(this.token && this.channelId);
  }

  async send(text, tier = 'ROUTINE') {
    if (!this.enabled) return;
    const color = tier === 'FLASH' ? 0xFF3B30 : tier === 'PRIORITY' ? 0xFFB800 : 0x0A84FF;
    const label = tier === 'FLASH' ? '🔴 FLASH' : tier === 'PRIORITY' ? '🟡 PRIORITY' : '🔵 ROUTINE';
    try {
      await fetch(`https://discord.com/api/v10/channels/${this.channelId}/messages`, {
        method: 'POST',
        headers: { 'Authorization': `Bot ${this.token}`, 'Content-Type': 'application/json', 'User-Agent': 'ORBIT/1.0' },
        body: JSON.stringify({ embeds: [{ title: `ORBIT — ${label}`, description: text, color, timestamp: new Date().toISOString() }] }),
      });
    } catch { /* non-fatal */ }
  }
}
