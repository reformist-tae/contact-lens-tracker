import type { ReactNode } from 'react';
import { AppState } from '../types';
import { formatDate, plural } from '../utils/dates';
import { Phase, computeStats, phaseFor } from '../utils/wear';
import { WearBar } from './WearBar';

const DOT: Record<Phase, string> = {
  fresh: 'bg-fresh',
  grace: 'bg-grace',
  over: 'bg-over',
};

// One figure and what it counts. Figures stay in ink; colour is left to the
// status marks so it keeps meaning one thing.
function Stat({ value, label, children }: { value: string; label: string; children?: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.25rem_1fr] items-baseline gap-x-3 py-4">
      <dt className="order-2 leading-snug text-balance">
        {label}
        {children && <span className="mt-0.5 block text-[15px] text-wrap text-ink-soft">{children}</span>}
      </dt>
      <dd className="order-1 text-[2rem] leading-none font-extrabold tracking-tight tabular-nums">{value}</dd>
    </div>
  );
}

export function StatsView({ state, today }: { state: AppState; today: string }) {
  const stats = computeStats(state, today);
  const { recommendedDays, extendedWearEnd } = state.settings;
  const box = state.currentBox;
  const loggedDays = stats.lensDays + stats.glassesDays;
  const lensShare = loggedDays ? Math.round((stats.lensDays / loggedDays) * 100) : 0;

  const heading = <h1 className="text-[2rem] leading-tight font-extrabold tracking-tight">Stats</h1>;

  if (stats.pairsOpened === 0 && loggedDays === 0) {
    return (
      <div>
        {heading}
        <p className="mt-3 text-xl text-ink-soft">
          Nothing to count yet. These fill in as you log your days on the Today tab.
        </p>
      </div>
    );
  }

  const average = stats.averageWear;
  const averagePhase = average === null ? null : phaseFor(average, state.settings);
  const averageNote =
    average === null
      ? ''
      : average <= recommendedDays
      ? `Within the recommended ${recommendedDays}`
      : average <= extendedWearEnd
      ? `${plural(average - recommendedDays, 'day')} past the recommended ${recommendedDays}`
      : `${plural(average - extendedWearEnd, 'day')} past your limit of ${extendedWearEnd}`;

  return (
    <div>
      {heading}
      {stats.since && <p className="mt-1 text-ink-soft">Since {formatDate(stats.since, 'full')}</p>}

      {average !== null && averagePhase ? (
        <section className="mt-6" aria-label="Average pair">
          <p>
            <span className="block text-[5.5rem] leading-[0.85] font-extrabold tracking-[-0.03em] tabular-nums">
              {average}
            </span>
            <span className="mt-3 block text-xl font-semibold">wear days from a pair, on average</span>
          </p>
          <div className="mt-4">
            <WearBar
              wearDays={average}
              recommended={recommendedDays}
              limit={extendedWearEnd}
              scale={Math.max(extendedWearEnd, average)}
            />
          </div>
          <p className="mt-3 flex items-center gap-2 text-[15px]">
            <span className={`size-2.5 shrink-0 rounded-full ${DOT[averagePhase]}`} aria-hidden="true" />
            {averageNote}
          </p>
        </section>
      ) : (
        <p className="mt-6 text-xl text-ink-soft">
          Finish your first pair to see how long a pair lasts you.
        </p>
      )}

      <dl className="mt-6 divide-y divide-foil border-t border-foil">
        {stats.finishedPairs > 0 && (
          <Stat
            value={`${stats.pastRecommended} of ${stats.finishedPairs}`}
            label={`pairs went past day ${recommendedDays}`}
          >
            {stats.pastLimit > 0
              ? `${stats.pastLimit} of them past day ${extendedWearEnd}`
              : `None went past day ${extendedWearEnd}`}
          </Stat>
        )}

        {stats.longestWear !== null && (
          <Stat value={String(stats.longestWear)} label="wear days from your longest pair">
            {stats.shortestWear !== stats.longestWear && `The shortest gave ${stats.shortestWear}`}
          </Stat>
        )}

        {loggedDays > 0 && (
          <Stat value={`${lensShare}%`} label="of logged days in lenses">
            {stats.lensDays} in lenses, {stats.glassesDays} in glasses
            <span className="mt-2 block h-2 rounded-full bg-foil/60" aria-hidden="true">
              <span className="block h-full rounded-full bg-ink-soft" style={{ width: `${lensShare}%` }} />
            </span>
          </Stat>
        )}

        {stats.daysBetweenPairs !== null && (
          <Stat value={String(stats.daysBetweenPairs)} label="days between new pairs, on average">
            A box of {box.totalPairs} lasts you about {plural(Math.round((stats.daysBetweenPairs * box.totalPairs) / 7), 'week')}
          </Stat>
        )}

        <Stat value={String(stats.pairsOpened)} label={stats.pairsOpened === 1 ? 'pair opened' : 'pairs opened'} />

        <Stat value={String(stats.boxDays)} label={stats.boxDays === 1 ? 'day since this box was opened' : 'days since this box was opened'}>
          {plural(box.totalPairs - box.remainingPairs, 'pair')} opened, {box.remainingPairs === 0 ? 'none' : box.remainingPairs} sealed
        </Stat>
      </dl>
    </div>
  );
}
