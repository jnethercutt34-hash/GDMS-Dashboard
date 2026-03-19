export class AnthropicProvider {
  constructor(apiKey, model = 'claude-opus-4-6') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async complete(systemPrompt, userPrompt) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'User-Agent': 'ORBIT/1.0',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.content?.[0]?.text?.trim();
    return (text && text.length > 50) ? text : null;
  }
}
