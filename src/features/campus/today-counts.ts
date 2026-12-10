// Campus mood (#283) and Mensa call (#285) answer the same way: one row per choice somebody made
// today, with how many people made it and whether one of them is you. Numbers only, never who.

export type TodayCount<T extends string> = { choice: T; people: number; mine: boolean };

// The rows from `campus_moods_today()` (`mood`) or `mensa_calls_today()` (`slot`), or null for a
// broken answer. Choices this version doesn't know (a newer list) are left out.
export function parseTodayCounts<T extends string>(
  data: unknown,
  column: "mood" | "slot",
  choices: readonly T[],
): TodayCount<T>[] | null {
  if (!Array.isArray(data)) {
    return null;
  }
  const counts: TodayCount<T>[] = [];
  for (const row of data) {
    if (typeof row !== "object" || row === null) {
      return null;
    }
    const record = row as Record<string, unknown>;
    const choice = record[column];
    const { people, mine } = record;
    if (typeof choice !== "string" || typeof people !== "number" || typeof mine !== "boolean") {
      return null;
    }
    if ((choices as readonly string[]).includes(choice) && people > 0) {
      counts.push({ choice: choice as T, people, mine });
    }
  }
  return counts;
}

// Your own choice in the counts, or null.
export function myChoice<T extends string>(counts: TodayCount<T>[]): T | null {
  return counts.find((count) => count.mine)?.choice ?? null;
}

// The counts after you pick `next` (or take your pick back with null), before the server
// answers, so a tap shows at once.
export function withMyChoice<T extends string>(counts: TodayCount<T>[], next: T | null, order: readonly T[]): TodayCount<T>[] {
  const without = counts
    .map((count) => (count.mine ? { ...count, people: count.people - 1, mine: false } : count))
    .filter((count) => count.people > 0);
  if (next === null) {
    return without;
  }
  const existing = without.find((count) => count.choice === next);
  const updated = existing
    ? without.map((count) => (count.choice === next ? { ...count, people: count.people + 1, mine: true } : count))
    : [...without, { choice: next, people: 1, mine: true }];
  return updated.sort((a, b) => order.indexOf(a.choice) - order.indexOf(b.choice));
}
