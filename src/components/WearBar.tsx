interface WearBarProps {
  wearDays: number;
  recommended: number;
  limit: number;
  scale: number; // the number of days the full width stands for
}

// Wear days drawn against the recommended days (the line) and the limit.
export function WearBar({ wearDays, recommended, limit, scale }: WearBarProps) {
  const pct = (n: number) => `${(n / scale) * 100}%`;
  const fresh = Math.min(wearDays, recommended);
  const grace = Math.max(0, Math.min(wearDays, limit) - recommended);
  const over = Math.max(0, wearDays - limit);

  return (
    <div className="relative h-3 rounded-full bg-foil/50" aria-hidden="true">
      <div className="flex h-full overflow-hidden rounded-full">
        <span className="bg-fresh" style={{ width: pct(fresh) }} />
        <span className="bg-grace" style={{ width: pct(grace) }} />
        <span className="bg-over" style={{ width: pct(over) }} />
      </div>
      <span className="absolute -inset-y-1 w-0.5 rounded-full bg-ink" style={{ left: pct(recommended) }} />
    </div>
  );
}
