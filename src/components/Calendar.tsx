import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppState } from '../types';
import { addDays, formatDate, toDateStr } from '../utils/dates';
import { DayInfo, Phase, buildDayMap, projectedDays } from '../utils/wear';

const WASH: Record<Phase, string> = {
  fresh: 'wash-fresh',
  grace: 'wash-grace',
  over: 'wash-over',
};

// Monday-first weekday names in the phone's own language.
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => formatDate(toDateStr(new Date(2024, 0, 1 + i)), 'weekday'));

function describe(date: string, info: DayInfo | undefined, projected: boolean): string {
  const day = formatDate(date, 'long');
  if (info?.kind === 'worn') return `${day}, lenses, day ${info.wearDay} of pair ${info.pairNumber ?? ''}`;
  if (info?.kind === 'rest') return `${day}, glasses`;
  if (projected) return `${day}, not logged, current pair still within its days`;
  return `${day}, not logged`;
}

interface CalendarProps {
  state: AppState;
  today: string;
  onSelectDate: (date: string) => void;
}

export function Calendar({ state, today, onSelectDate }: CalendarProps) {
  const [month, setMonth] = useState(() => today.slice(0, 7)); // YYYY-MM
  const days = useMemo(() => buildDayMap(state), [state]);
  const projected = useMemo(() => projectedDays(state, today), [state, today]);

  const [year, monthNum] = month.split('-').map(Number);
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const lead = (new Date(year, monthNum - 1, 1).getDay() + 6) % 7;
  const shift = (by: number) => setMonth(toDateStr(new Date(year, monthNum - 1 + by, 1)).slice(0, 7));

  // Consecutive worn days of one pair join into a single band.
  const run = (date: string) => (days[date]?.kind === 'worn' ? days[date].pairId ?? 'none' : null);

  const { recommendedDays, extendedWearEnd } = state.settings;

  return (
    <section aria-labelledby="calendar-month">
      <div className="flex items-center justify-between">
        <h2 id="calendar-month" className="text-2xl font-bold tracking-tight">
          {formatDate(`${month}-01`, 'month')}
        </h2>
        <div className="flex items-center">
          {month !== today.slice(0, 7) && (
            <button type="button" onClick={() => setMonth(today.slice(0, 7))} className="link mr-1 px-2 text-[15px]">
              This month
            </button>
          )}
          <button type="button" onClick={() => shift(-1)} className="grid size-11 place-items-center rounded-full" aria-label="Previous month">
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => shift(1)} className="grid size-11 place-items-center rounded-full" aria-label="Next month">
            <ChevronRight className="size-6" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 text-center text-sm text-ink-soft" aria-hidden="true">
        {WEEKDAYS.map(name => (
          <span key={name} className="py-1">{name}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5">
        {Array.from({ length: lead }, (_, i) => <span key={`lead-${i}`} />)}

        {Array.from({ length: daysInMonth }, (_, i) => {
          const dayNum = i + 1;
          const date = `${month}-${String(dayNum).padStart(2, '0')}`;
          const info = days[date];
          const isToday = date === today;
          const isFuture = date > today;
          const isProjected = !info && projected.includes(date);
          const isLastProjected = isProjected && date === projected[projected.length - 1];

          const key = run(date);
          // A band only gets a rounded end where the run really starts or stops,
          // so a run that wraps to the next week reads as one piece.
          const joinsLeft = key !== null && run(addDays(date, -1)) === key;
          const joinsRight = key !== null && run(addDays(date, 1)) === key;

          return (
            <button
              key={date}
              type="button"
              disabled={isFuture}
              onClick={() => onSelectDate(date)}
              aria-label={describe(date, info, isProjected)}
              aria-current={isToday ? 'date' : undefined}
              className="relative grid h-13 place-items-center tabular-nums"
            >
              {info?.kind === 'worn' && info.phase && (
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-1.5 ${WASH[info.phase]} ${joinsLeft ? 'left-0' : 'left-1 rounded-l-full'} ${joinsRight ? '-right-px' : 'right-1 rounded-r-full'}`}
                />
              )}

              <span
                className={`relative grid size-9 place-items-center rounded-full text-[17px] ${
                  isToday ? 'font-extrabold outline-2 -outline-offset-2 outline-ink' : ''
                } ${info?.kind === 'rest' && !isToday ? 'border-[1.5px] border-dashed border-ink-soft' : ''} ${
                  info ? 'font-semibold' : isFuture && !isProjected ? 'text-ink-soft/70' : 'text-ink-soft'
                }`}
              >
                {dayNum}
              </span>

              {isProjected && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 size-1.5 rounded-full ${isLastProjected ? 'bg-fresh' : 'border-[1.5px] border-fresh'}`}
                />
              )}
            </button>
          );
        })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
        <li className="flex items-center gap-2">
          <span className="wash-fresh h-3.5 w-6 rounded-full" aria-hidden="true" />
          Days 1 to {recommendedDays}
        </li>
        <li className="flex items-center gap-2">
          <span className="wash-grace h-3.5 w-6 rounded-full" aria-hidden="true" />
          {recommendedDays + 1} to {extendedWearEnd}
        </li>
        <li className="flex items-center gap-2">
          <span className="wash-over h-3.5 w-6 rounded-full" aria-hidden="true" />
          Past {extendedWearEnd}
        </li>
        <li className="flex items-center gap-2">
          <span className="size-3.5 rounded-full border-[1.5px] border-dashed border-ink-soft" aria-hidden="true" />
          Glasses
        </li>
        <li className="flex items-center gap-2">
          <span className="size-1.5 rounded-full border-[1.5px] border-fresh" aria-hidden="true" />
          Days left if worn daily
        </li>
      </ul>
    </section>
  );
}
