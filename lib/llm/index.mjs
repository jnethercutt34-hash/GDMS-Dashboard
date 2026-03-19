// LLM Provider factory — supports Anthropic, OpenAI, Gemini, OpenRouter, Mistral
import { loadEnv } from '../../apis/utils/env.mjs';

export function createLLMProvider() {
  const env = loadEnv();
  const provider = env.LLM_PROVIDER?.toLowerCase();
  const key = env.LLM_API_KEY;
  const model = env.LLM_MODEL;
  if (!provider || !key) return null;

  const map = {
    anthropic:   () => import('./anthropic.mjs').then(m => new m.AnthropicProvider(key, model)),
    openai:      () => import('./openai.mjs').then(m => new m.OpenAIProvider(key, model)),
    gemini:      () => import('./gemini.mjs').then(m => new m.GeminiProvider(key, model)),
    openrouter:  () => import('./openrouter.mjs').then(m => new m.OpenRouterProvider(key, model)),
    mistral:     () => import('./mistral.mjs').then(m => new m.MistralProvider(key, model)),
  };

  return map[provider] ? map[provider]() : Promise.resolve(null);
}
