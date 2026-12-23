import { AppSettings, AppState, DailyLog, PairSession } from '../types';
import { addDays, diffDays } from './dates';

// A pair is "fresh" up to the recommended days, in "grace" up to the limit,
// and "over" after that. Only days the lenses were worn count.
export type Phase = 'fresh' | 'grace' | 'over';

export function phaseFor(wearDay: number, settings: AppSettings): Phase {
  if (wearDay <= settings.recommendedDays) return 'fresh';
  if (wearDay <= settings.extendedWearEnd) return 'grace';
  return 'over';
}

export function wearCount(pairId: string, logs: Record<string, DailyLog>): number {
  let n = 0;
  for (const log of Object.values(logs)) {
    if (log.worn && log.pairId === pairId) n++;
  }
  return n;
}

export function activePairOf(state: AppState): PairSession | undefined {
  return state.sessions.find(s => s.id === state.activePairId);
}

export interface DayInfo {
  kind: 'worn' | 'rest';
  pairId: string | null;
  pairNumber: number | null;
  wearDay: number; // 0 for a rest day
  phase: Phase | null;
}

// Every logged date, with its wear-day number inside its pair.
export function buildDayMap(state: AppState): Record<string, DayInfo> {
  const pairNumbers = new Map(state.sessions.map(s => [s.id, s.pairNumberInBox]));
  const counters = new Map<string, number>();
  const map: Record<string, DayInfo> = {};

  const logs = Object.values(state.logs).sort((a, b) => a.date.localeCompare(b.date));
  for (const log of logs) {
    const pairNumber = log.pairId ? pairNumbers.get(log.pairId) ?? null : null;
    if (!log.worn) {
      map[log.date] = { kind: 'rest', pairId: log.pairId, pairNumber, wearDay: 0, phase: null };
      continue;
    }
    const key = log.pairId ?? '';
    const wearDay = (counters.get(key) ?? 0) + 1;
    counters.set(key, wearDay);
    map[log.date] = {
      kind: 'worn',
      pairId: log.pairId,
      pairNumber,
      wearDay,
      phase: phaseFor(wearDay, state.settings),
    };
  }
  return map;
}

// The dates the rest of the recommended days would land on if the current
// pair is worn every day from the next unlogged day.
export function projectedDays(state: AppState, today: string): string[] {
  const pair = activePairOf(state);
  if (!pair) return [];
  const remaining = state.settings.recommendedDays - wearCount(pair.id, state.logs);
  if (remaining <= 0) return [];
  const start = state.logs[today] ? addDays(today, 1) : today;
  return Array.from({ length: remaining }, (_, i) => addDays(start, i));
}

// The pair that was in use on a given date.
export function sessionForDate(state: AppState, date: string): PairSession | undefined {
  return state.sessions
    .filter(s => s.startDate <= date && (s.endDate === null || date < s.endDate))
    .sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
}

export interface PairSummary {
  session: PairSession;
  isActive: boolean;
  wearDays: number;
  restDays: number;
  lastWorn: string | null;
  notes: { date: string; text: string }[];
}

export function summarisePairs(state: AppState): PairSummary[] {
  return state.sessions
    .filter(s => s.status !== 'discarded')
    .map(session => {
      const logs = Object.values(state.logs)
        .filter(l => l.pairId === session.id)
        .sort((a, b) => a.date.localeCompare(b.date));
      const worn = logs.filter(l => l.worn);
      return {
        session,
        isActive: session.id === state.activePairId,
        wearDays: worn.length,
        restDays: logs.length - worn.length,
        lastWorn: worn.length ? worn[worn.length - 1].date : null,
        notes: logs.filter(l => l.notes).map(l => ({ date: l.date, text: l.notes as string })),
      };
    })
    .sort((a, b) => b.session.startDate.localeCompare(a.session.startDate));
}

export interface Stats {
  finishedPairs: number; // completed pairs with at least one wear day
  averageWear: number | null;
  longestWear: number | null;
  shortestWear: number | null;
  pastRecommended: number;
  pastLimit: number;
  lensDays: number;
  glassesDays: number;
  pairsOpened: number;
  since: string | null; // the earliest pair or logged day
  daysBetweenPairs: number | null; // calendar days from opening one pair to opening the next
  boxDays: number;
}

export function computeStats(state: AppState, today: string): Stats {
  const pairs = summarisePairs(state);
  const finished = pairs.filter(p => !p.isActive && p.wearDays > 0);
  const wear = finished.map(p => p.wearDays);
  const spans = finished
    .filter(p => p.session.endDate)
    .map(p => diffDays(p.session.startDate, p.session.endDate as string));
  const mean = (list: number[]) => Math.round(list.reduce((sum, n) => sum + n, 0) / list.length);

  const logs = Object.values(state.logs) as DailyLog[];
  const dates = [...pairs.map(p => p.session.startDate), ...logs.map(l => l.date)].sort();

  return {
    finishedPairs: finished.length,
    averageWear: wear.length ? mean(wear) : null,
    longestWear: wear.length ? Math.max(...wear) : null,
    shortestWear: wear.length ? Math.min(...wear) : null,
    pastRecommended: wear.filter(n => n > state.settings.recommendedDays).length,
    pastLimit: wear.filter(n => n > state.settings.extendedWearEnd).length,
    lensDays: logs.filter(l => l.worn).length,
    glassesDays: logs.filter(l => !l.worn).length,
    pairsOpened: pairs.length,
    since: dates[0] ?? null,
    daysBetweenPairs: spans.length ? mean(spans) : null,
    boxDays: Math.max(0, diffDays(state.currentBox.openedDate, today)),
  };
}