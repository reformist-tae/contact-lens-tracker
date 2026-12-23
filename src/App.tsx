/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { CalendarCheck, ChartNoAxesColumn, Layers, Settings } from 'lucide-react';
import { AppSettings, AppState, DailyLog, LogEntry, PairSession } from './types';
import { loadAppState, saveAppState } from './utils/storage';
import { formatDate, toDateStr } from './utils/dates';
import { sessionForDate } from './utils/wear';
import { triggerCelebration } from './utils/confetti';
import {
  cancelNotification,
  initNotificationChannel,
  requestNotificationPermission,
  scheduleNotification,
} from './utils/notifications';
import { Hero } from './components/Hero';
import { TodayPrompt } from './components/TodayPrompt';
import { Calendar } from './components/Calendar';
import { Supply } from './components/Supply';
import { PairsView } from './components/PairsView';
import { StatsView } from './components/StatsView';
import { SettingsView } from './components/SettingsView';
import { LogSheet } from './components/LogSheet';

const TABS = [
  { id: 'today', label: 'Today', Icon: CalendarCheck },
  { id: 'pairs', label: 'Pairs', Icon: Layers },
  { id: 'stats', label: 'Stats', Icon: ChartNoAxesColumn },
  { id: 'settings', label: 'Settings', Icon: Settings },
] as const;

type Tab = (typeof TABS)[number]['id'];

// Today's date, kept current if the app is left open overnight.
function useToday(): string {
  const [today, setToday] = useState(() => toDateStr());
  useEffect(() => {
    const refresh = () => setToday(toDateStr());
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, []);
  return today;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [tab, setTab] = useState<Tab>('today');
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const today = useToday();

  const stateRef = useRef(state);
  stateRef.current = state;
  const notificationsInitialized = useRef(false);
  const settingsEffectFirstRun = useRef(true);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    if (notificationsInitialized.current) return;
    notificationsInitialized.current = true;

    const init = async () => {
      await initNotificationChannel();
      const granted = await requestNotificationPermission();
      const { pushNotificationsEnabled, reminderTime } = stateRef.current.settings;
      if (granted && pushNotificationsEnabled) {
        const [hour, minute] = reminderTime.split(':').map(Number);
        await scheduleNotification(hour, minute);
      }
    };
    init();

    // Tapping the reminder, or receiving it with the app open, opens today's log.
    const promptForToday = () => {
      const date = toDateStr();
      if (!stateRef.current.logs[date]) {
        setTab('today');
        setSheetDate(date);
      }
    };
    const tapListener = LocalNotifications.addListener('localNotificationActionPerformed', promptForToday);
    const foregroundListener = LocalNotifications.addListener('localNotificationReceived', promptForToday);

    return () => {
      tapListener.then(h => h.remove());
      foregroundListener.then(h => h.remove());
    };
  }, []);

  useEffect(() => {
    if (settingsEffectFirstRun.current) {
      settingsEffectFirstRun.current = false;
      return;
    }
    if (!Capacitor.isNativePlatform()) return;
    if (state.settings.pushNotificationsEnabled) {
      const [hour, minute] = state.settings.reminderTime.split(':').map(Number);
      scheduleNotification(hour, minute);
    } else {
      cancelNotification();
    }
  }, [state.settings.pushNotificationsEnabled, state.settings.reminderTime]);

  const saveLog = ({ date, worn, newPair, notes }: LogEntry) => {
    setState(prev => {
      let sessions = prev.sessions;
      let box = prev.currentBox;
      let activePairId = prev.activePairId;
      let logs = prev.logs;
      let pairId: string | null;

      if (worn && newPair) {
        const id = `pair_${Date.now()}`;
        const session: PairSession = {
          id,
          pairNumberInBox: Math.min(box.totalPairs, box.totalPairs - box.remainingPairs + 1),
          boxId: box.id,
          startDate: date,
          endDate: null,
          status: 'active',
        };
        sessions = [
          ...sessions.map(s => (s.status === 'active' ? { ...s, status: 'completed' as const, endDate: date } : s)),
          session,
        ];
        box = { ...box, remainingPairs: Math.max(0, box.remainingPairs - 1) };

        // If the new pair is being backdated, days already logged after it move across too.
        if (activePairId) {
          const moved: Record<string, DailyLog> = {};
          for (const log of Object.values(logs) as DailyLog[]) {
            moved[log.date] = log.date > date && log.pairId === activePairId ? { ...log, pairId: id } : log;
          }
          logs = moved;
        }
        activePairId = id;
        pairId = id;
      } else {
        // Keep a day with the pair it already belongs to; never pull an old day onto the current pair.
        pairId = prev.logs[date]?.pairId ?? sessionForDate(prev, date)?.id ?? prev.activePairId;
      }

      return {
        ...prev,
        sessions,
        currentBox: box,
        activePairId,
        logs: { ...logs, [date]: { date, worn, pairId, notes } },
        lastCheckinDate: toDateStr(),
      };
    });
    if (worn && newPair) triggerCelebration();
  };

  const clearLog = (date: string) => {
    setState(prev => {
      const { [date]: _removed, ...logs } = prev.logs;
      return { ...prev, logs };
    });
  };

  const startNewBox = () => {
    setState(prev => ({
      ...prev,
      currentBox: {
        id: `box_${Date.now()}`,
        name: `${prev.settings.lensBrand || 'Contact lenses'} (6-Pack)`,
        totalPairs: 6,
        remainingPairs: 6,
        openedDate: toDateStr(),
      },
      dismissedLowStockAlert: false,
    }));
  };

  const adjustBoxCount = (delta: number) => {
    setState(prev => ({
      ...prev,
      currentBox: {
        ...prev.currentBox,
        remainingPairs: Math.min(prev.currentBox.totalPairs, Math.max(0, prev.currentBox.remainingPairs + delta)),
      },
    }));
  };

  const saveSettings = (settings: AppSettings) => {
    setState(prev => ({
      ...prev,
      settings,
      currentBox: {
        ...prev.currentBox,
        name: `${settings.lensBrand || 'Contact lenses'} (6-Pack)`,
      },
    }));
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col">
      <main className="flex-1 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-32">
        {tab === 'today' && (
          <div className="grid gap-10">
            <div>
              <p className="text-center text-[15px] text-ink-soft">{formatDate(today, 'long')}</p>
              <Hero state={state} today={today} />
              <TodayPrompt state={state} today={today} onLog={saveLog} onEdit={() => setSheetDate(today)} />
            </div>
            <Calendar state={state} today={today} onSelectDate={setSheetDate} />
            <Supply state={state} onStartNewBox={startNewBox} onAdjustCount={adjustBoxCount} />
          </div>
        )}
        {tab === 'pairs' && <PairsView state={state} />}
        {tab === 'stats' && <StatsView state={state} today={today} />}
        {tab === 'settings' && <SettingsView settings={state.settings} onSave={saveSettings} />}
      </main>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-foil bg-saline/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
      >
        <div className="mx-auto grid max-w-[30rem] grid-cols-4 px-2 py-2">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                window.scrollTo(0, 0);
              }}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-sm ${
                tab === id ? 'font-bold text-ink' : 'text-ink-soft'
              }`}
            >
              <span className={`grid h-8 w-16 place-items-center rounded-full ${tab === id ? 'bg-tint' : ''}`}>
                <Icon className="size-[22px]" strokeWidth={tab === id ? 2.4 : 2} aria-hidden="true" />
              </span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      <LogSheet
        date={sheetDate}
        today={today}
        state={state}
        onSave={saveLog}
        onClear={clearLog}
        onClose={() => setSheetDate(null)}
      />
    </div>
  );
}
