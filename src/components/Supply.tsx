import { useState } from 'react';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import { AppState } from '../types';
import { formatDate, plural } from '../utils/dates';
import { activePairOf } from '../utils/wear';

interface SupplyProps {
  state: AppState;
  onStartNewBox: () => void;
  onAdjustCount: (delta: number) => void;
}

// The box drawn as its blister strip: peeled pockets on the left, the pair
// in use, then the sealed foil ones still to come.
function BlisterStrip({ total, opened, hasCurrent }: { total: number; opened: number; hasCurrent: boolean }) {
  return (
    <div
      className="flex gap-2"
      role="img"
      aria-label={`${plural(opened, 'pair')} opened, ${plural(total - opened, 'pair')} sealed`}
    >
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const isCurrent = hasCurrent && n === opened;
        const isOpened = n <= opened;
        return (
          <span
            key={n}
            className={`grid aspect-square flex-1 place-items-center rounded-[28%] border-[1.5px] ${
              isCurrent ? 'border-ink bg-blister' : isOpened ? 'border-dashed border-foil' : 'border-foil bg-foil'
            }`}
          >
            <span
              className={`size-[58%] rounded-full border-[1.5px] ${
                isCurrent
                  ? 'border-ink bg-tint'
                  : isOpened
                  ? 'border-dashed border-foil'
                  : 'border-saline/70 bg-saline/45'
              }`}
            />
          </span>
        );
      })}
    </div>
  );
}

export function Supply({ state, onStartNewBox, onAdjustCount }: SupplyProps) {
  const [confirmingNewBox, setConfirmingNewBox] = useState(false);
  const [fixingCount, setFixingCount] = useState(false);

  const box = state.currentBox;
  const { lensBrand, reorderUrl } = state.settings;
  const opened = box.totalPairs - box.remainingPairs;
  const pair = activePairOf(state);
  const low = box.remainingPairs <= 2;

  const remainingLine =
    box.remainingPairs === 0
      ? 'The box is empty'
      : `${plural(box.remainingPairs, 'sealed pair')} left`;

  return (
    <section aria-labelledby="supply-heading">
      <h2 id="supply-heading" className="text-2xl font-bold tracking-tight">In the box</h2>
      <p className="mt-1 text-ink-soft">
        {lensBrand || 'Contact lenses'}, opened {formatDate(box.openedDate)}
      </p>

      <div className="mt-4">
        <BlisterStrip total={box.totalPairs} opened={opened} hasCurrent={pair?.boxId === box.id} />
      </div>

      <p className={`mt-4 text-xl font-semibold ${box.remainingPairs === 0 ? 'text-over' : low ? 'text-grace' : ''}`}>
        {remainingLine}
        {low && box.remainingPairs > 0 && <span className="font-normal">. Time to reorder.</span>}
      </p>

      {fixingCount ? (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-blister py-2 pr-2 pl-5">
          <span id="count-label" className="font-semibold">Sealed pairs</span>
          <div className="flex items-center gap-1" role="group" aria-labelledby="count-label">
            <button
              type="button"
              onClick={() => onAdjustCount(-1)}
              disabled={box.remainingPairs === 0}
              className="grid size-11 place-items-center rounded-full border-[1.5px] border-foil disabled:opacity-40"
              aria-label="One fewer sealed pair"
            >
              <Minus className="size-5" aria-hidden="true" />
            </button>
            <span className="w-8 text-center text-xl font-bold tabular-nums" aria-live="polite">{box.remainingPairs}</span>
            <button
              type="button"
              onClick={() => onAdjustCount(1)}
              disabled={box.remainingPairs === box.totalPairs}
              className="grid size-11 place-items-center rounded-full border-[1.5px] border-foil disabled:opacity-40"
              aria-label="One more sealed pair"
            >
              <Plus className="size-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setFixingCount(false)} className="link ml-2 px-2">
              Done
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setFixingCount(true)} className="link text-[15px] font-normal text-ink-soft">
          Count is wrong
        </button>
      )}

      <div className="mt-3 grid gap-3">
        {reorderUrl ? (
          <a href={reorderUrl} target="_blank" rel="noopener noreferrer" className={`btn ${low ? 'btn-primary' : ''}`}>
            Order more
            <ArrowUpRight className="size-5" aria-hidden="true" />
          </a>
        ) : (
          <p className="text-[15px] text-ink-soft">Add your shop&rsquo;s link in Settings to reorder from here.</p>
        )}

        {confirmingNewBox ? (
          <div className="rounded-2xl bg-blister p-4">
            <p className="font-semibold">Start a new box of {box.totalPairs}?</p>
            <p className="mt-1 text-[15px] text-ink-soft">The count resets to {box.totalPairs} sealed pairs.</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onStartNewBox();
                  setConfirmingNewBox(false);
                }}
                className="btn btn-primary"
              >
                Start new box
              </button>
              <button type="button" onClick={() => setConfirmingNewBox(false)} className="btn btn-quiet">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmingNewBox(true)} className="btn btn-quiet">
            Start a new box
          </button>
        )}
      </div>
    </section>
  );
}
