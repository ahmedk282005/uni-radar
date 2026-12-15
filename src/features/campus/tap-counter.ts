// The counter next to "I'm here" (owner, Dec 11): how often everyone has tapped it so far.
// The phone shows the server's total plus the taps it has seen since (its own and other people's
// floats), so the number climbs live; the next answer from the server replaces the guess.

// What the database sends: a whole number, possibly as a string (bigint).
export function parseTapTotal(data: unknown): number | null {
  const value = typeof data === "string" ? Number(data) : data;
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

export type TapTotal = {
  // The server's last answer (null: not known yet).
  base: number | null;
  // Taps seen on this phone since that answer.
  seen: number;
};

export const NO_TOTAL: TapTotal = { base: null, seen: 0 };

export function shownTotal(total: TapTotal): number | null {
  return total.base === null ? null : total.base + total.seen;
}

// Taps that floated by (yours or someone else's).
export function addSeen(total: TapTotal, taps: number): TapTotal {
  return { ...total, seen: total.seen + taps };
}

// A fresh answer from the server already includes everything before it. Never shows a smaller
// number than before, though: taps seen just now may not have reached the server yet.
export function withServerTotal(total: TapTotal, server: number): TapTotal {
  const before = shownTotal(total);
  if (before !== null && server < before) {
    return { base: server, seen: before - server };
  }
  return { base: server, seen: 0 };
}

// The counter starts again every day at midnight Berlin time (owner, Dec 14): the server does it,
// and the phone has to notice too, or a phone left open overnight would keep showing yesterday.
// The date in Berlin as "2026-12-14", worked out by hand with the EU summer-time rule (UTC+2 from
// the last Sunday in March 01:00 UTC to the last Sunday in October 01:00 UTC, else UTC+1),
// because not every phone's JavaScript engine has full time-zone support in Intl.
function lastSundayUtc(year: number, month: number): number {
  const last = new Date(Date.UTC(year, month + 1, 0, 1));
  return last.getTime() - last.getUTCDay() * 86_400_000;
}

export function berlinDay(now: Date): string {
  const year = now.getUTCFullYear();
  const isSummer =
    now.getTime() >= lastSundayUtc(year, 2) && now.getTime() < lastSundayUtc(year, 9);
  const local = new Date(now.getTime() + (isSummer ? 2 : 1) * 3_600_000);
  return local.toISOString().slice(0, 10);
}

// "12,345" in English, "12.345" in German. By hand rather than Intl, which not every phone's
// JavaScript engine formats the same way.
export function formatCount(count: number, language: "en" | "de"): string {
  const digits = String(Math.max(0, Math.floor(count)));
  const separator = language === "de" ? "." : ",";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

// Goals that get bigger as everyone taps more (owner, Dec 11): 100, 250, 500, 1,000, 2,500,
// 5,000, 10,000, … The bar under the counter fills towards the next one.
const GOAL_STEPS = [1, 2.5, 5];
const FIRST_GOAL = 100;

export function goalAt(index: number): number {
  const step = GOAL_STEPS[index % GOAL_STEPS.length];
  return FIRST_GOAL * step * 10 ** Math.floor(index / GOAL_STEPS.length);
}

export type TapGoal = {
  // The goal already reached (0 before the first one).
  previous: number;
  next: number;
  // How far from `previous` to `next`, 0 to 1.
  progress: number;
};

export function tapGoal(total: number): TapGoal {
  let index = 0;
  while (goalAt(index) <= total) {
    index += 1;
  }
  const previous = index === 0 ? 0 : goalAt(index - 1);
  const next = goalAt(index);
  return { previous, next, progress: (total - previous) / (next - previous) };
}

// The goal passed between two totals, e.g. 9,998 → 10,003 passes 10,000 (null: none). Several at
// once (a long time away) only celebrates the biggest.
export function goalPassed(before: number, after: number): number | null {
  if (after <= before) {
    return null;
  }
  const reached = tapGoal(after).previous;
  return reached > before ? reached : null;
}
