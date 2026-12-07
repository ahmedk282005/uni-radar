import "@/lib/install-local-storage";

import { parseMenuDays } from "./menu";
import type { MenuDay } from "./types";

// The last menu, kept on the phone so the tab shows it at once (and offline) while a fresh one
// loads. Only the public menu, nothing about the person.
const CACHE_KEY = "uni-radar.mensa-menu";

export type CachedMenu = { days: MenuDay[]; fetchedAt: Date };

export function readCachedMenu(): CachedMenu | null {
  const stored = localStorage.getItem(CACHE_KEY);
  if (stored === null) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(stored);
    if (typeof value !== "object" || value === null || !("fetchedAt" in value) || !("days" in value)) {
      return null;
    }
    const fetchedAt = new Date(String(value.fetchedAt));
    if (Number.isNaN(fetchedAt.getTime())) {
      return null;
    }
    // Checked like a fresh answer, so an older app version's format can't break the tab.
    return { days: parseMenuDays(value.days), fetchedAt };
  } catch {
    return null;
  }
}

export function saveMenu(menu: CachedMenu): void {
  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({
      fetchedAt: menu.fetchedAt.toISOString(),
      // Back in OpenMensa's shape, so reading it goes through the same parser.
      days: menu.days.map((day) => ({
        date: day.date,
        closed: day.closed,
        meals: day.meals.map((meal) => ({
          id: meal.id,
          name: meal.name,
          category: meal.category,
          prices: { students: meal.studentPrice },
          notes: meal.notes,
        })),
      })),
    }),
  );
}
