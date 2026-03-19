// ORBIT Configuration
import { loadEnv } from './apis/utils/env.mjs';
const env = loadEnv();

export const config = {
  port: parseInt(env.PORT || '3118'),
  sweepIntervalMs: parseInt(env.SWEEP_INTERVAL_MS || '900000'),

  llm: {
    provider: env.LLM_PROVIDER || null,
    apiKey: env.LLM_API_KEY || null,
    model: env.LLM_MODEL || null,
  },

  samGov: { apiKey: env.SAM_GOV_API_KEY || null },
  congress: { apiKey: env.CONGRESS_API_KEY || null },
  spaceTrack: {
    email: env.SPACETRACK_EMAIL || null,
    password: env.SPACETRACK_PASSWORD || null,
  },

  telegram: {
    botToken: env.TELEGRAM_BOT_TOKEN || null,
    chatId: env.TELEGRAM_CHAT_ID || null,
  },

  discord: {
    botToken: env.DISCORD_BOT_TOKEN || null,
    channelId: env.DISCORD_CHANNEL_ID || null,
  },

  delta: {
    thresholds: {
      total_contract_value: 10,
      gd_stock: 3,
      lmt_stock: 3,
      noc_stock: 3,
      rklb_stock: 5,
      ita_etf: 2,
      launches_upcoming: 2,
      contract_awards: 3,
      procurement_notices: 5,
      patent_filings: 10,
      news_count: 20,
      kp_index: 2,
      sources_ok: 1,
    },
  },

  alerts: {
    flash:    { cooldownMin: 5,  maxPerHour: 6 },
    priority: { cooldownMin: 30, maxPerHour: 4 },
    routine:  { cooldownMin: 60, maxPerHour: 2 },
  },
};
