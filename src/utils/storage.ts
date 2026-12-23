import { AppState, DailyLog, PairSession } from '../types';
import { addDays, toDateStr } from './dates';

// Unchanged since v1 so data already on a phone keeps loading.
const STORAGE_KEY = 'android_lens_tracker_state_v1';

const DEFAULT_SETTINGS = {
  recommendedDays: 14,
  extendedWearStart: 15,
  extendedWearEnd: 21,
  reminderTime: '08:30',
  pushNotificationsEnabled: true,
  lensBrand: '',
  reorderUrl: '',
};

// A real first run: a sealed box and nothing logged.
function createEmptyState(): AppState {
  return {
    currentBox: {
      id: 'box_1',
      name: 'Contact lenses (6-Pack)',
      totalPairs: 6,
      remainingPairs: 6,
      openedDate: toDateStr(),
    },
    activePairId: null,
    sessions: [],
    logs: {},
    settings: { ...DEFAULT_SETTINGS },
    dismissedLowStockAlert: false,
    lastCheckinDate: null,
  };
}

// Sample history for working on the app in a browser. Never used in a build.
function createDemoState(): AppState {
  const today = toDateStr();
  const boxId = 'box_1';
  const sessions: PairSession[] = [];
  const logs: Record<string, DailyLog> = {};

  // [days ago started, days ago replaced (null = still in use), rest days, notes]
  const pairs: [number, number | null, number[], Record<number, string>][] = [
    [50, 34, [], { 36: 'Right lens felt gritty by evening' }],
    [34, 18, [27], {}],
    [18, 10, [], { 11: 'Tore the left lens taking it out' }],
    [10, null, [4], { 4: 'Wore glasses to rest my eyes' }],
  ];

  pairs.forEach(([from, to, rest, notes], i) => {
    const id = `pair_${i + 1}`;
    sessions.push({
      id,
      pairNumberInBox: i + 1,
      boxId,
      startDate: addDays(today, -from),
      endDate: to === null ? null : addDays(today, -to),
      status: to === null ? 'active' : 'completed',
    });
    for (let ago = from; ago > (to ?? 0); ago--) {
      const date = addDays(today, -ago);
      logs[date] = { date, worn: !rest.includes(ago), pairId: id, notes: notes[ago] };
    }
  });

  return {
    currentBox: {
      id: boxId,
      name: 'Acuvue Oasys (6-Pack)',
      totalPairs: 6,
      remainingPairs: 2,
      openedDate: addDays(today, -50),
    },
    activePairId: 'pair_4',
    sessions,
    logs,
    settings: {
      ...DEFAULT_SETTINGS,
      lensBrand: 'Acuvue Oasys',
      reorderUrl: 'https://www.specsavers.co.nz',
    },
    dismissedLowStockAlert: false,
    lastCheckinDate: addDays(today, -1),
  };
}

export function loadAppState(): AppState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.currentBox && parsed.sessions && parsed.logs) {
        return { ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } };
      }
    }
  } catch (e) {
    console.error('Failed to load state from localStorage', e);
  }
  return import.meta.env.DEV ? createDemoState() : createEmptyState();
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state to localStorage', e);
  }
}
