import "@/lib/install-local-storage";

import type { Lesson } from "./timetable";

// The timetable lives on this phone only, like the rest of the Wallet (owner's choice, #227): it
// says where someone is at what time, so it never goes to our server. It remembers whose it is,
// so another account signed in on the same phone never sees it; signing back in brings it back.
// Deleting the account removes it.
const TIMETABLE_KEY = "uni-radar.wallet.timetable";

// Where it came from: TUNE's calendar link (fetched again now and then; the link has a personal
// key in it, so it's kept like a password: on the phone only), or a file picked once.
export type TimetableSource = { kind: "link"; url: string } | { kind: "file"; name: string | null };

export type StoredTimetable = {
  userId: string;
  source: TimetableSource;
  // When the calendar was last read (ms).
  updatedAt: number;
  lessons: Lesson[];
};

export function loadTimetable(userId: string): StoredTimetable | null {
  const stored = localStorage.getItem(TIMETABLE_KEY);
  if (stored === null) {
    return null;
  }
  try {
    const timetable = JSON.parse(stored) as StoredTimetable;
    return timetable.userId === userId && Array.isArray(timetable.lessons) ? timetable : null;
  } catch {
    return null;
  }
}

export function saveTimetable(timetable: StoredTimetable): void {
  localStorage.setItem(TIMETABLE_KEY, JSON.stringify(timetable));
}

export function removeTimetable(): void {
  localStorage.removeItem(TIMETABLE_KEY);
}
