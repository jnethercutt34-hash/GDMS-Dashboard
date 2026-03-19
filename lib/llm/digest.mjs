// Space Intelligence Digest — DIA/NGA analyst style narrative
export async function generateDigest(llmProvider, synthesized) {
  if (!llmProvider) return null;

  const { contracts, launches, patents, stocks, spaceWeather, delta, meta } = synthesized;
  const failedSources = meta?.sourcesFailed > 0 ? `Note: ${meta.sourcesFailed} sources unavailable this sweep.` : '';

  const systemPrompt = `You are a defense intelligence analyst writing a Space Intelligence Digest in the style of a DIA/NGA analyst brief.
Be factual, concise, and analytical. Use active voice. No filler phrases. 3-5 paragraphs total.
Structure: (1) Contract & procurement activity (2) Launch activity (3) AI & tech intelligence (4) Agency developments (5) Watch items for next 2 weeks.
${failedSources}`;

  const context = buildContext(synthesized);

  try {
    const provider = await llmProvider;
    if (!provider) return null;
    const text = await provider.complete(systemPrompt, context);
    if (!text || text.length < 100) return null;
    return { text, generatedAt: new Date().toISOString() };
  } catch {
    return null;
  }
}

function buildContext({ contracts, launches, patents, stocks, spaceWeather, news, delta }) {
  const lines = [];

  lines.push(`CONTRACTS: ${contracts?.awards?.length || 0} awards totaling $${((contracts?.totalValue || 0) / 1e6).toFixed(1)}M`);
  if (contracts?.awards?.length) {
    lines.push('Top awards: ' + contracts.awards.slice(0, 3).map(a => `${a.vendor} $${((a.amount||0)/1e6).toFixed(1)}M (${a.agency})`).join('; '));
  }
  lines.push(`Open notices: ${contracts?.notices?.length || 0}`);

  lines.push(`LAUNCHES: ${launches?.upcoming?.length || 0} upcoming, ${launches?.recent?.length || 0} recent`);
  if (launches?.upcoming?.length) {
    lines.push('Next: ' + launches.upcoming.slice(0, 3).map(l => `${l.name} T${l.tMinusH > 0 ? '-' : '+'}${Math.abs(l.tMinusH || 0).toFixed(0)}h (${l.orbit || 'TBD'})`).join('; '));
  }

  lines.push(`SPACE WEATHER: Kp=${spaceWeather?.kpIndex || 0} (${spaceWeather?.kpLabel || 'UNKNOWN'}), Active flares: ${spaceWeather?.activeFlares?.length || 0}`);

  const gdStk = stocks?.find?.(s => s.ticker === 'GD');
  const lmtStk = stocks?.find?.(s => s.ticker === 'LMT');
  if (gdStk && lmtStk) lines.push(`STOCKS: GD ${gdStk.changePct > 0 ? '+' : ''}${gdStk.changePct}%, LMT ${lmtStk.changePct > 0 ? '+' : ''}${lmtStk.changePct}%`);

  if (delta && !delta.firstRun) lines.push(`DELTA: ${delta.summary.direction} — ${delta.summary.totalChanges} changes, ${delta.summary.criticalChanges} critical`);

  return lines.join('\n');
}
