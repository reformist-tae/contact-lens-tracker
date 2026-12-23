import { Check } from 'lucide-react';
import { AppState, LogEntry } from '../types';
import { activePairOf, wearCount } from '../utils/wear';

interface TodayPromptProps {
  state: AppState;
  today: string;
  onLog: (entry: LogEntry) => void;
  onEdit: () => void;
}

// The one thing the app is opened for each day: a single tap to log it.
export function TodayPrompt({ state, today, onLog, onEdit }: TodayPromptProps) {
  const log = state.logs[today];
  const pair = activePairOf(state);
  const boxEmpty = state.currentBox.remainingPairs === 0;

  if (log) {
    return (
      <section className="flex items-center justify-between gap-3 rounded-3xl bg-blister py-2 pr-3 pl-5">
        <p className="flex items-center gap-2.5 text-[17px] font-semibold">
          <Check className="size-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          {log.worn ? 'Lenses today' : 'Glasses today'}
        </p>
        <button type="button" onClick={onEdit} className="link px-2">
          Change
        </button>
      </section>
    );
  }

  const lenses = () => onLog({ date: today, worn: true, newPair: false });
  const glasses = () => onLog({ date: today, worn: false, newPair: false });
  const newPair = () => onLog({ date: today, worn: true, newPair: true });

  const due = pair ? wearCount(pair.id, state.logs) >= state.settings.recommendedDays : false;

  return (
    <section className="rounded-3xl bg-blister p-5" aria-labelledby="today-question">
      <h2 id="today-question" className="text-xl font-bold">
        {pair ? 'Wearing lenses today?' : 'Ready to start?'}
      </h2>

      {!pair && (
        <button type="button" onClick={newPair} disabled={boxEmpty} className="btn btn-primary mt-4 w-full">
          Open a new pair
        </button>
      )}

      {pair && !due && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" onClick={lenses} className="btn btn-primary">
              Yes, lenses
            </button>
            <button type="button" onClick={glasses} className="btn">
              No, glasses
            </button>
          </div>
          <button type="button" onClick={newPair} disabled={boxEmpty} className="link mt-2 disabled:opacity-40">
            I opened a new pair
          </button>
        </>
      )}

      {pair && due && (
        <div className="mt-4 grid gap-3">
          <button type="button" onClick={newPair} disabled={boxEmpty} className="btn btn-primary">
            Yes, a new pair
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={lenses} className="btn">
              Same pair
            </button>
            <button type="button" onClick={glasses} className="btn">
              No, glasses
            </button>
          </div>
        </div>
      )}

      {boxEmpty && (
        <p className="mt-3 text-[15px] text-ink-soft">
          The box is empty. Start a new box below to open a pair.
        </p>
      )}
    </section>
  );
}
