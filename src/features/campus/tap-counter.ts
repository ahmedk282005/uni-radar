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

// "12,345" in English, "12.345" in German. By hand rather than Intl, which not every phone's
// JavaScript engine formats the same way.
export function formatCount(count: number, language: "en" | "de"): string {
  const digits = String(Math.max(0, Math.floor(count)));
  const separator = language === "de" ? "." : ",";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}
