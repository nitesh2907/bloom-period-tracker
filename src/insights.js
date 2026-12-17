// Numbers for the Insights screen, worked out from her logged periods and daily logs.
import { addDays, diffDays, fromKey, todayKey } from './dates';
import { cycleGaps, periodLength, sortedPeriods } from './cycle';
import { SYMPTOMS } from './health';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthLabel = (key) => MONTHS[fromKey(key).getMonth()];

// A gap this long or short is probably a missed or wrong log, not a real cycle.
const isRealGap = (days) => days >= 15 && days <= 60;

export function getInsights(periods, logs = {}, avgPeriod = 5) {
  const list = sortedPeriods(periods);
  const today = todayKey();

  // 1. Last 6 cycle lengths (gap from one period start to the next).
  const cycles = cycleGaps(list)
    .filter((g) => isRealGap(g.days))
    .slice(-6)
    .map((g) => ({ ...g, label: monthLabel(g.from), normal: g.days >= 21 && g.days <= 35 }));
  const avgCycle = cycles.length ? Math.round(cycles.reduce((s, g) => s + g.days, 0) / cycles.length) : null;
  const shortest = cycles.length ? Math.min(...cycles.map((g) => g.days)) : null;
  const longest = cycles.length ? Math.max(...cycles.map((g) => g.days)) : null;
  const variation = cycles.length >= 2 ? longest - shortest : null;
  // Doctors call cycles "regular" when they change by about a week or less.
  const regularity = variation === null ? null : variation <= 7 ? 'regular' : variation <= 20 ? 'a bit irregular' : 'irregular';

  // 2. Period length (only periods that have ended).
  const lengths = list
    .filter((p) => p.end)
    .map((p) => ({ start: p.start, days: periodLength(p), label: monthLabel(p.start) }))
    .filter((p) => p.days > 0 && p.days <= 15)
    .slice(-6);
  const avgLength = lengths.length ? Math.round((lengths.reduce((s, p) => s + p.days, 0) / lengths.length) * 10) / 10 : null;

  // Each period's days → used for pain and symptoms. A cycle runs from one start to the day before the next.
  const windows = list.map((p, i) => {
    const next = list[i + 1];
    const end = next ? addDays(next.start, -1) : today;
    return { start: p.start, end: end < p.start ? p.start : end, periodEnd: p.end || addDays(p.start, Math.max(avgPeriod, 1) - 1) };
  });
  const recent = windows.slice(-6);
  const logDays = Object.keys(logs).sort();
  const daysIn = (w) => logDays.filter((k) => k >= w.start && k <= w.end);

  // 3. Pain trend: the worst pain she logged in each of her last 6 cycles.
  const pain = recent
    .map((w) => {
      const days = daysIn(w).filter((k) => logs[k] && (logs[k].pain > 0 || logs[k].flow));
      if (!days.length) return null;
      const values = days.map((k) => Number(logs[k].pain) || 0);
      const painDays = values.filter((v) => v > 0);
      return {
        start: w.start,
        label: monthLabel(w.start),
        max: Math.max(...values),
        avg: painDays.length ? Math.round((painDays.reduce((s, v) => s + v, 0) / painDays.length) * 10) / 10 : 0,
      };
    })
    .filter(Boolean);
  let painTrend = null;
  if (pain.length >= 3) {
    const half = Math.floor(pain.length / 2);
    const mean = (arr) => arr.reduce((s, p) => s + p.max, 0) / arr.length;
    const diff = mean(pain.slice(-half)) - mean(pain.slice(0, half));
    painTrend = diff >= 1 ? 'up' : diff <= -1 ? 'down' : 'steady';
  }

  // 4. Most common symptoms in the last 6 cycles (counted as days she ticked it).
  const since = recent.length ? recent[0].start : null;
  const counts = {};
  let loggedDays = 0;
  for (const k of logDays) {
    if (since && k < since) continue;
    if (k > today) continue;
    const syms = (logs[k] && logs[k].symptoms) || [];
    if (syms.length) loggedDays++;
    for (const sym of syms) counts[sym] = (counts[sym] || 0) + 1;
  }
  const order = (sym) => (SYMPTOMS.indexOf(sym) === -1 ? 99 : SYMPTOMS.indexOf(sym));
  const symptoms = Object.entries(counts)
    .map(([name, days]) => ({ name, days }))
    .sort((a, b) => b.days - a.days || order(a.name) - order(b.name))
    .slice(0, 5);

  return {
    cycles,
    avgCycle,
    shortest,
    longest,
    variation,
    regularity,
    lengths,
    avgLength,
    pain,
    painTrend,
    symptoms,
    symptomDays: loggedDays,
    periodsLogged: list.length,
    trackingDays: list.length ? diffDays(list[0].start, today) + 1 : 0,
  };
}
