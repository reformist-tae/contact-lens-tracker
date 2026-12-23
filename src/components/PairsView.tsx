import { AppState } from '../types';
import { formatDate, plural } from '../utils/dates';
import { PairSummary, summarisePairs } from '../utils/wear';
import { WearBar } from './WearBar';

function dateRange({ session, isActive, lastWorn }: PairSummary): string {
  const start = formatDate(session.startDate);
  if (isActive) return `${start} to now`;
  const end = lastWorn ?? session.endDate;
  return end && end !== session.startDate ? `${start} to ${formatDate(end)}` : start;
}

export function PairsView({ state }: { state: AppState }) {
  const pairs = summarisePairs(state);
  const { recommendedDays, extendedWearEnd } = state.settings;

  const scale = Math.max(extendedWearEnd, ...pairs.map(p => p.wearDays));

  return (
    <div>
      <h1 className="text-[2rem] leading-tight font-extrabold tracking-tight">Pairs</h1>

      {pairs.length === 0 && (
        <p className="mt-3 text-xl text-ink-soft">
          Nothing here yet. Open your first pair on the Today tab and it will show up with its wear days.
        </p>
      )}

      {pairs.length > 0 && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft">
          <span className="h-3.5 w-0.5 rounded-full bg-ink" aria-hidden="true" />
          The line marks day {recommendedDays}
        </p>
      )}

      <ol className="mt-2 divide-y divide-foil">
        {pairs.map(pair => (
          <li key={pair.session.id} className="py-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-bold">
                Pair {pair.session.pairNumberInBox}
                {pair.isActive && <span className="ml-2 text-[15px] font-semibold text-ink-soft">in use</span>}
              </h2>
              <p className="text-[15px] text-ink-soft">{dateRange(pair)}</p>
            </div>

            <div className="mt-3">
              <WearBar wearDays={pair.wearDays} recommended={recommendedDays} limit={extendedWearEnd} scale={scale} />
            </div>

            <p className="mt-2.5">
              {pair.wearDays === 0 ? 'No wear days logged' : plural(pair.wearDays, 'wear day')}
              {pair.restDays > 0 && <span className="text-ink-soft">, {plural(pair.restDays, 'day')} in glasses</span>}
            </p>

            {pair.notes.length > 0 && (
              <dl className="mt-2 grid gap-1.5 text-[15px]">
                {pair.notes.map(note => (
                  <div key={note.date} className="grid grid-cols-[4rem_1fr] gap-2">
                    <dt className="text-ink-soft">{formatDate(note.date, 'short')}</dt>
                    <dd>{note.text}</dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
