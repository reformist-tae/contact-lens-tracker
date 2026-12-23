import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import { AppState, LogEntry } from '../types';
import { formatDate, plural } from '../utils/dates';
import { activePairOf, sessionForDate, wearCount } from '../utils/wear';

interface LogSheetProps {
  date: string | null; // null when closed
  today: string;
  state: AppState;
  onSave: (entry: LogEntry) => void;
  onClear: (date: string) => void;
  onClose: () => void;
}

const CHOICE =
  'flex min-h-13 cursor-pointer items-center gap-3 rounded-2xl border-[1.5px] border-foil px-4 font-semibold has-[:checked]:border-ink has-[:checked]:bg-tint has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink';

function LogForm({ date, today, state, onSave, onClear, onClose }: LogSheetProps & { date: string }) {
  const existing = state.logs[date];
  const activePair = activePairOf(state);
  const boxEmpty = state.currentBox.remainingPairs === 0;

  // A day before the current pair was opened belongs to whichever pair was in
  // use then, so there is no pair to choose.
  const canChoosePair = !activePair || date >= activePair.startDate;
  const pairThen = sessionForDate(state, date);

  const [worn, setWorn] = useState(existing ? existing.worn : true);
  const [newPair, setNewPair] = useState(!existing && !activePair);
  const [notes, setNotes] = useState(existing?.notes ?? '');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({ date, worn, newPair: worn && newPair, notes: notes.trim() || undefined });
    onClose();
  };

  const nothingToWear = worn && !activePair && !pairThen && boxEmpty;

  return (
    <form onSubmit={handleSubmit} className="flex max-h-[90dvh] flex-col">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <h2 className="text-2xl leading-tight font-bold tracking-tight">
          {date === today ? 'Today' : formatDate(date, 'long')}
          {date === today && <span className="block text-[17px] font-normal tracking-normal text-ink-soft">{formatDate(date, 'long')}</span>}
        </h2>
        <button type="button" onClick={onClose} className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full" aria-label="Close">
          <X className="size-6" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-5 overflow-y-auto px-5 pt-4 pb-5">
        <fieldset>
          <legend className="sr-only">What you wore</legend>
          <div className="grid grid-cols-2 gap-3">
            <label className={`${CHOICE} justify-center`}>
              <input type="radio" name="worn" className="sr-only" checked={worn} onChange={() => setWorn(true)} />
              Lenses
            </label>
            <label className={`${CHOICE} justify-center`}>
              <input type="radio" name="worn" className="sr-only" checked={!worn} onChange={() => setWorn(false)} />
              Glasses
            </label>
          </div>
        </fieldset>

        {worn && canChoosePair && (
          <fieldset>
            <legend className="mb-2 font-semibold">Which pair?</legend>
            <div className="grid gap-3">
              {activePair && (
                <label className={`${CHOICE} justify-between`}>
                  <input type="radio" name="pair" className="sr-only" checked={!newPair} onChange={() => setNewPair(false)} />
                  <span>The pair in use</span>
                  <span className="font-normal text-ink-soft">{plural(wearCount(activePair.id, state.logs), 'day')} worn</span>
                </label>
              )}
              <label className={`${CHOICE} justify-between ${boxEmpty ? 'opacity-40' : ''}`}>
                <input
                  type="radio"
                  name="pair"
                  className="sr-only"
                  checked={newPair}
                  disabled={boxEmpty}
                  onChange={() => setNewPair(true)}
                />
                <span>A new pair</span>
                <span className="font-normal text-ink-soft">
                  {boxEmpty ? 'Box is empty' : `${state.currentBox.remainingPairs} left in the box`}
                </span>
              </label>
            </div>
          </fieldset>
        )}

        {worn && !canChoosePair && pairThen && (
          <p className="text-ink-soft">This day counts towards pair {pairThen.pairNumberInBox}.</p>
        )}

        <label className="grid gap-1.5">
          <span className="font-semibold">Note</span>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Dry eyes, a torn lens, anything worth remembering"
            rows={2}
            className="field resize-none py-3"
          />
        </label>

        <div className="grid gap-1">
          <button type="submit" disabled={nothingToWear} className="btn btn-primary w-full">
            Save
          </button>
          {existing && (
            <button
              type="button"
              onClick={() => {
                onClear(date);
                onClose();
              }}
              className="link justify-center font-normal text-ink-soft"
            >
              Clear this day
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

export function LogSheet(props: LogSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = props.date !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={props.onClose}
      onClick={e => {
        if (e.target === e.currentTarget) props.onClose();
      }}
      className="sheet mx-auto mt-auto mb-0 w-full max-w-[30rem] rounded-t-[2rem] bg-saline pb-[env(safe-area-inset-bottom)] text-ink"
    >
      {props.date && <LogForm key={props.date} {...props} date={props.date} />}
    </dialog>
  );
}
