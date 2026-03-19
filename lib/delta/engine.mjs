// Delta Engine — compares two sweep snapshots, detects significant changes
import { config } from '../../orbit.config.mjs';

const thresholds = config.delta.thresholds;

const NUMERIC_METRICS = [
  { key: 'total_contract_value', extract: d => d.contracts?.totalValue,                              label: 'Total Contract Value', threshold: thresholds.total_contract_value },
  { key: 'gd_stock',             extract: d => d.stocks?.find(s => s.ticker === 'GD')?.price,        label: 'GD Stock',             threshold: thresholds.gd_stock },
  { key: 'lmt_stock',            extract: d => d.stocks?.find(s => s.ticker === 'LMT')?.price,       label: 'LMT Stock',            threshold: thresholds.lmt_stock },
  { key: 'noc_stock',            extract: d => d.stocks?.find(s => s.ticker === 'NOC')?.price,       label: 'NOC Stock',            threshold: thresholds.noc_stock },
  { key: 'rklb_stock',           extract: d => d.stocks?.find(s => s.ticker === 'RKLB')?.price,      label: 'RKLB Stock',           threshold: thresholds.rklb_stock },
  { key: 'ita_etf',              extract: d => d.stocks?.find(s => s.ticker === 'ITA')?.price,       label: 'ITA ETF',              threshold: thresholds.ita_etf },
];

const COUNT_METRICS = [
  { key: 'launches_upcoming',    extract: d => d.launches?.upcomingCount ?? d.launches?.upcoming?.length ?? 0, label: 'Upcoming Launches',    threshold: thresholds.launches_upcoming },
  { key: 'contract_awards',      extract: d => d.contracts?.awardsCount  ?? d.contracts?.awards?.length  ?? 0, label: 'Contract Awards',      threshold: thresholds.contract_awards },
  { key: 'procurement_notices',  extract: d => d.contracts?.notices?.length ?? 0,                              label: 'Procurement Notices',  threshold: thresholds.procurement_notices },
  { key: 'news_count',           extract: d => d.news?.count ?? d.news?.length ?? 0,                           label: 'News Items',           threshold: thresholds.news_count },
  { key: 'kp_index',             extract: d => d.spaceWeather?.kpIndex ?? 0,                                   label: 'Kp Index',             threshold: thresholds.kp_index },
  { key: 'sources_ok',           extract: d => d.meta?.sourcesOk ?? 0,                                        label: 'Sources OK',           threshold: thresholds.sources_ok },
];

export function computeDelta(current, previous, isFirstRun = false) {
  // Suppress alerts on first run — no baseline to compare against
  if (isFirstRun || !previous) {
    return { summary: { direction: 'initializing', totalChanges: 0, criticalChanges: 0 }, signals: { new: [], escalated: [], deescalated: [] }, firstRun: true };
  }

  const signals = [];

  for (const m of NUMERIC_METRICS) {
    const curr = m.extract(current);
    const prev = m.extract(previous);
    if (curr == null || prev == null || prev === 0) continue;
    const pct = Math.abs((curr - prev) / prev) * 100;
    if (pct >= m.threshold) {
      signals.push({ key: m.key, label: m.label, type: 'numeric', curr, prev, pct: Math.round(pct), dir: curr > prev ? 'up' : 'down', severity: pct >= m.threshold * 2 ? 'high' : 'moderate' });
    }
  }

  for (const m of COUNT_METRICS) {
    const curr = m.extract(current);
    const prev = m.extract(previous);
    if (curr == null || prev == null) continue;
    const diff = Math.abs(curr - prev);
    if (diff >= m.threshold) {
      signals.push({ key: m.key, label: m.label, type: 'count', curr, prev, diff, dir: curr > prev ? 'up' : 'down', severity: diff >= m.threshold * 2 ? 'high' : 'moderate' });
    }
  }

  const criticalChanges = signals.filter(s => s.severity === 'high').length;
  const direction = computeDirection(signals);

  return {
    summary: { direction, totalChanges: signals.length, criticalChanges },
    signals: { new: signals, escalated: [], deescalated: [] },
  };
}

function computeDirection(signals) {
  if (!signals.length) return 'quiet';
  const upCount = signals.filter(s => s.dir === 'up').length;
  const downCount = signals.filter(s => s.dir === 'down').length;
  if (upCount > downCount * 1.5) return 'opportunity';
  if (downCount > upCount * 1.5) return 'quiet';
  return 'mixed';
}
