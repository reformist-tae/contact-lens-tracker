import { useState } from 'react';
import type { FormEvent } from 'react';
import { Minus, Plus } from 'lucide-react';
import { AppSettings } from '../types';

interface StepperProps {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function Stepper({ id, label, hint, value, min, max, onChange }: StepperProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p id={id} className="font-semibold">{label}</p>
        <p className="text-[15px] text-ink-soft">{hint}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1" role="group" aria-labelledby={id}>
        <button
          type="button"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          className="grid size-11 place-items-center rounded-full border-[1.5px] border-foil disabled:opacity-40"
          aria-label="One day fewer"
        >
          <Minus className="size-5" aria-hidden="true" />
        </button>
        <span className="w-9 text-center text-xl font-bold tabular-nums" aria-live="polite">{value}</span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          className="grid size-11 place-items-center rounded-full border-[1.5px] border-foil disabled:opacity-40"
          aria-label="One day more"
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface SettingsViewProps {
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
}

export function SettingsView({ settings, onSave }: SettingsViewProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const dirty = JSON.stringify(form) !== JSON.stringify(settings);
  const set = (patch: Partial<AppSettings>) => setForm(prev => ({ ...prev, ...patch }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({ ...form, extendedWearStart: form.recommendedDays + 1, lensBrand: form.lensBrand.trim(), reorderUrl: form.reorderUrl.trim() });
  };

  return (
    <form onSubmit={handleSubmit}>
      <h1 className="text-[2rem] leading-tight font-extrabold tracking-tight">Settings</h1>

      <section className="mt-6" aria-labelledby="schedule-heading">
        <h2 id="schedule-heading" className="text-xl font-bold">Wear schedule</h2>
        <div className="mt-1 divide-y divide-foil">
          <Stepper
            id="recommended"
            label="Replace after"
            hint="Wear days your optometrist recommends"
            value={form.recommendedDays}
            min={1}
            max={60}
            onChange={recommendedDays =>
              set({ recommendedDays, extendedWearEnd: Math.max(form.extendedWearEnd, recommendedDays + 1) })
            }
          />
          <Stepper
            id="limit"
            label="Hard limit"
            hint="Days past this show red"
            value={form.extendedWearEnd}
            min={form.recommendedDays + 1}
            max={90}
            onChange={extendedWearEnd => set({ extendedWearEnd })}
          />
        </div>
      </section>

      <section className="mt-8" aria-labelledby="reminder-heading">
        <h2 id="reminder-heading" className="text-xl font-bold">Daily reminder</h2>
        <div className="mt-1 divide-y divide-foil">
          <label className="flex items-center justify-between gap-4 py-3">
            <span>
              <span className="block font-semibold">Remind me to log</span>
              <span className="block text-[15px] text-ink-soft">A notification each day, even when the app is closed</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={form.pushNotificationsEnabled}
              onChange={e => set({ pushNotificationsEnabled: e.target.checked })}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="relative h-8 w-14 shrink-0 rounded-full bg-foil transition-colors peer-checked:bg-action peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-saline after:transition-transform peer-checked:after:translate-x-6 motion-reduce:transition-none motion-reduce:after:transition-none"
            />
          </label>
          <label className={`flex items-center justify-between gap-4 py-3 ${form.pushNotificationsEnabled ? '' : 'opacity-40'}`}>
            <span className="font-semibold">Time</span>
            <input
              type="time"
              value={form.reminderTime}
              disabled={!form.pushNotificationsEnabled}
              onChange={e => set({ reminderTime: e.target.value })}
              className="field w-auto tabular-nums"
            />
          </label>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="lenses-heading">
        <h2 id="lenses-heading" className="text-xl font-bold">Your lenses</h2>
        <div className="mt-3 grid gap-4">
          <label className="grid gap-1.5">
            <span className="font-semibold">Brand</span>
            <input
              type="text"
              value={form.lensBrand}
              onChange={e => set({ lensBrand: e.target.value })}
              placeholder="Acuvue Oasys"
              className="field"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="font-semibold">Where you reorder</span>
            <input
              type="url"
              inputMode="url"
              value={form.reorderUrl}
              onChange={e => set({ reorderUrl: e.target.value })}
              placeholder="https://"
              className="field"
            />
            <span className="text-[15px] text-ink-soft">The Order more button opens this page.</span>
          </label>
        </div>
      </section>

      <button type="submit" disabled={!dirty} className="btn btn-primary mt-8 w-full">
        {dirty ? 'Save changes' : 'Saved'}
      </button>
    </form>
  );
}
