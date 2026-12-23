import { AppState } from '../types';
import { addDays, formatDate, plural } from '../utils/dates';
import { Phase, activePairOf, phaseFor, wearCount } from '../utils/wear';

const NUMERAL: Record<Phase, string> = {
  fresh: 'text-ink',
  grace: 'text-grace',
  over: 'text-over',
};

const BAR: Record<Phase, string> = {
  fresh: 'bg-fresh',
  grace: 'bg-grace',
  over: 'bg-over',
};

function statusLine(count: number, recommended: number, limit: number): string {
  const left = recommended - count;
  if (left > 0) return `${plural(left, 'day')} left`;
  if (left === 0) return `All ${recommended} days worn. Open a new pair`;
  const past = `${plural(count - recommended, 'day')} past ${recommended}`;
  return count <= limit ? `${past}. Replace soon` : `${past}. Replace now`;
}

// Set like an eye chart: the line that matters most is the biggest, and each
// line under it is smaller, so the count reads even without lenses in.
export function Hero({ state, today }: { state: AppState; today: string }) {
  const pair = activePairOf(state);

  if (!pair) {
    return (
      <section className="pt-10 pb-8 text-center" aria-label="Current pair">
        <h1 className="text-[2.5rem] leading-none font-extrabold tracking-tight">No pair open</h1>
        <p className="mx-auto mt-4 max-w-[18rem] text-xl text-ink-soft">
          Open one from the box to start counting its days.
        </p>
      </section>
    );
  }

  const { recommendedDays, extendedWearEnd } = state.settings;
  const count = wearCount(pair.id, state.logs);
  const phase = phaseFor(count, state.settings);
  const left = recommendedDays - count;

  // The date the last recommended day lands on if the pair is worn daily.
  const nextWear = state.logs[today] ? addDays(today, 1) : today;
  const lastDay = left > 0 ? addDays(nextWear, left - 1) : null;

  return (
    <section className="pt-4 pb-8 text-center" aria-label="Current pair">
      <h1>
        <span className="sr-only">Day </span>
        <span
          key={count}
          className={`tick block text-[clamp(8rem,42vw,11rem)] leading-[0.8] font-extrabold tracking-[-0.04em] tabular-nums ${NUMERAL[phase]}`}
        >
          {count}
        </span>
        <span className="mt-4 block text-[2rem] leading-none font-bold tracking-tight">
          of {plural(recommendedDays, 'day')}
        </span>
      </h1>

      <p className="mt-5 text-xl leading-snug font-semibold">
        {statusLine(count, recommendedDays, extendedWearEnd)}
      </p>
      <span className={`mx-auto mt-3 block h-1.5 w-28 rounded-full ${BAR[phase]}`} aria-hidden="true" />

      <p className="mt-5 text-[17px] tracking-[0.01em]">
        Pair {pair.pairNumberInBox}, opened {formatDate(pair.startDate)}
      </p>
      <p className="mt-1.5 text-[15px] tracking-[0.02em] text-ink-soft">
        {lastDay
          ? `Day ${recommendedDays} falls on ${formatDate(lastDay)} if worn daily`
          : count <= extendedWearEnd
          ? `Your limit is day ${extendedWearEnd}`
          : `Your limit was day ${extendedWearEnd}`}
      </p>
    </section>
  );
}
