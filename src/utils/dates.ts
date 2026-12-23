// Dates are stored as local YYYY-MM-DD strings, which sort and compare as text.

export function toDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, days: number): string {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + days);
  return toDateStr(date);
}

// Whole days from a to b.
export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
}

const formats = {
  // 28 Jun 2026
  full: new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }),
  // Wednesday 23 December
  long: new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }),
  // Wed 23 Dec
  medium: new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
  // 23 Dec
  short: new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }),
  // December 2026
  month: new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }),
  // Wed
  weekday: new Intl.DateTimeFormat(undefined, { weekday: 'short' }),
};

export function formatDate(dateStr: string, style: keyof typeof formats = 'medium'): string {
  // Some locales put a comma after the weekday; it reads better without.
  return formats[style].format(parseDate(dateStr)).replace(',', '');
}

export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}
