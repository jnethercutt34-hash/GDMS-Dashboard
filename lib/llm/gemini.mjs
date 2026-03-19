export class GeminiProvider {
  constructor(apiKey, model = 'gemini-1.5-pro') { this.apiKey = apiKey; this.model = model; }
  async complete(systemPrompt, userPrompt) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ORBIT/1.0' },
      body: JSON.stringify({ contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }] }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return (text && text.length > 50) ? text : null;
  }
}
