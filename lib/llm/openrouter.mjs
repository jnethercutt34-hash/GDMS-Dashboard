export class OpenRouterProvider {
  constructor(apiKey, model = 'anthropic/claude-opus-4-6') { this.apiKey = apiKey; this.model = model; }
  async complete(systemPrompt, userPrompt) {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${this.apiKey}`, 'Content-Type': 'application/json', 'User-Agent': 'ORBIT/1.0' },
      body: JSON.stringify({ model: this.model, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }] }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return (text && text.length > 50) ? text : null;
  }
}
