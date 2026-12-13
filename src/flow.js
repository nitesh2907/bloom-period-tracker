// Flow logged several times a day: log.entries = [{ id, time: 'HH:MM' | null, flow }]
import { addDays, diffDays, todayKey } from './dates';
import { periodLength, sortedPeriods } from './cycle';

export const FLOW_LEVEL = { spotting: 1, light: 2, medium: 3, heavy: 4, very_heavy: 5 };
export const FLOW_COLOR = { spotting: '#F9C9D3', light: '#F4A3B3', medium: '#E04F6B', heavy: '#B83252', very_heavy: '#7A1028' };
export const FLOW_NAME = { spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy', very_heavy: 'Very heavy' };

const pad = (n) => String(n).padStart(2, '0');

export function nowTime() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Accepts 9:30, 09.30, 930, 9:30 pm, 9pm, 21:05
export function parseTime(text) {
  const t = (text || '').trim().toLowerCase().replace(/\s+/g, '');
  const m = t.match(/^(\d{1,2})(?:[:.]?(\d{2}))?(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    if (m[3] === 'pm' && h !== 12) h += 12;
    if (m[3] === 'am' && h === 12) h = 0;
  }
  if (h > 23 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

export function prettyTime(hhmm) {
  if (!hhmm) return 'No time';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
}

export const minutesOf = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

// All flow entries of a day, oldest first. Old logs (one flow, no time) become one entry.
export function entriesOf(log) {
  if (log?.entries?.length) return [...log.entries].sort((a, b) => (a.time || '') < (b.time || '') ? -1 : 1);
  if (log?.flow) return [{ id: 'old', time: null, flow: log.flow }];
  return [];
}

export function heaviest(entries) {
  return entries.reduce((best, e) => (!best || FLOW_LEVEL[e.flow] > FLOW_LEVEL[best] ? e.flow : best), null);
}

// Days that belong to one period (for the pattern view).
export function daysOfPeriod(p, avgPeriod) {
  const today = todayKey();
  let len = periodLength(p);
  if (!len) len = Math.min(Math.max(diffDays(p.start, today) + 1, 1), Math.max(avgPeriod, 1));
  const days = [];
  for (let i = 0; i < Math.min(len, 15); i++) {
    const k = addDays(p.start, i);
    if (k > today) break;
    days.push(k);
  }
  return days;
}

// Simple, honest observations from everything she has logged with a time.
export function flowInsights(logs, periods, avgPeriod) {
  const byDay = {}; // period day number -> levels
  let morning = [];
  let later = [];
  let timed = 0;
  for (const p of sortedPeriods(periods)) {
    daysOfPeriod(p, avgPeriod).forEach((k, i) => {
      for (const e of entriesOf(logs[k])) {
        const lv = FLOW_LEVEL[e.flow];
        (byDay[i + 1] = byDay[i + 1] || []).push(lv);
        if (e.time) {
          timed++;
          (minutesOf(e.time) < 12 * 60 ? morning : later).push(lv);
        }
      }
    });
  }
  const out = [];
  const avg = (a) => a.reduce((s, n) => s + n, 0) / a.length;
  const dayNums = Object.keys(byDay).map(Number);
  if (dayNums.length >= 2) {
    const top = dayNums.reduce((b, d) => (avg(byDay[d]) > avg(byDay[b]) ? d : b), dayNums[0]);
    out.push(`Your flow is usually heaviest on day ${top}.`);
    const lastDay = Math.max(...dayNums);
    if (avg(byDay[lastDay]) <= 2 && lastDay > 2) out.push(`By day ${lastDay} it usually gets light.`);
  }
  if (morning.length >= 2 && later.length >= 2) {
    const diff = avg(morning) - avg(later);
    if (diff >= 0.5) out.push('Your flow is heavier in the morning than later in the day.');
    else if (diff <= -0.5) out.push('Your flow is heavier in the afternoon and night than in the morning.');
    else out.push('Your flow stays about the same through the day.');
  }
  return { insights: out, timed };
}
