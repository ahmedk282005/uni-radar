import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";

import { strings } from "@/lib/i18n/strings";

import { pickCalendarFile } from "./pick-calendar-file";
import { downloadTimetable, readCalendarBytes } from "./read-timetable";
import { timetableStrings } from "./strings";
import { calendarLink, mergeLessons, needsRefresh } from "./timetable";
import { loadTimetable, removeTimetable, saveTimetable, type StoredTimetable } from "./timetable-storage";

// After a failed update, wait this long before trying again by itself ("Update now" always tries
// at once), so a phone without signal doesn't ask TUNE every minute.
const RETRY_AFTER_FAILURE_MS = 15 * 60 * 1000;

// What an add/update action reports back to the sheet: nothing (done or cancelled), or what went
// wrong, shown under the button.
export type ActionResult = { ok: true } | { ok: false; message: string } | { ok: false; canceled: true };

// The timetable on the Wallet tab: the saved one at once; with a calendar link, a fresh one
// when it's six hours old, checked when the tab opens and when the app comes back. A clock
// moves "Now" and "Today" along while the tab is open.
export function useTimetable(userId: string) {
  const [timetable, setTimetable] = useState<StoredTimetable | null>(() => loadTimetable(userId));
  const [now, setNow] = useState(() => new Date());
  const [isUpdating, setIsUpdating] = useState(false);
  // An automatic update that failed: the saved timetable stays, with a line saying it may be old.
  const [updateError, setUpdateError] = useState<string | null>(null);
  // Only read and written inside the actions below, never while rendering.
  const latest = useRef(timetable);
  const isFetching = useRef(false);
  const lastFailure = useRef(0);

  const keep = useCallback((next: StoredTimetable | null) => {
    if (next === null) {
      removeTimetable();
    } else {
      saveTimetable(next);
    }
    latest.current = next;
    setTimetable(next);
  }, []);

  // Reads the calendar link again. `force`: the "Update now" button.
  const update = useCallback(
    async (force: boolean): Promise<ActionResult> => {
      const current = new Date();
      setNow(current);
      const stored = latest.current;
      if (stored === null || stored.source.kind !== "link" || isFetching.current) {
        return { ok: true };
      }
      if (!force && !needsRefresh(stored.updatedAt, current)) {
        return { ok: true };
      }
      if (!force && current.getTime() - lastFailure.current < RETRY_AFTER_FAILURE_MS) {
        return { ok: true };
      }
      isFetching.current = true;
      setIsUpdating(true);
      const outcome = await downloadTimetable(stored.source.url, current);
      isFetching.current = false;
      setIsUpdating(false);
      if (!outcome.ok) {
        lastFailure.current = Date.now();
        setUpdateError(outcome.message);
        return { ok: false, message: outcome.message };
      }
      // Removed or replaced while this was loading: that wins.
      if (latest.current !== stored) {
        return { ok: true };
      }
      setUpdateError(null);
      keep({ ...stored, updatedAt: Date.now(), lessons: outcome.lessons });
      return { ok: true };
    },
    [keep],
  );

  useFocusEffect(
    useCallback(() => {
      void update(false);
      const timer = setInterval(() => setNow(new Date()), 60 * 1000);
      const listener = AppState.addEventListener("change", (appState) => {
        if (appState === "active") void update(false);
      });
      return () => {
        clearInterval(timer);
        listener.remove();
      };
    }, [update]),
  );

  const addFromLink = useCallback(
    async (input: string): Promise<ActionResult> => {
      const url = calendarLink(input);
      if (url === null) {
        return { ok: false, message: strings(timetableStrings).notALink };
      }
      const current = new Date();
      const outcome = await downloadTimetable(url, current);
      if (!outcome.ok) {
        return { ok: false, message: outcome.message };
      }
      setUpdateError(null);
      keep({ userId, source: { kind: "link", url }, updatedAt: Date.now(), lessons: outcome.lessons });
      return { ok: true };
    },
    [keep, userId],
  );

  const addFromFile = useCallback(async (): Promise<ActionResult> => {
    const picked = await pickCalendarFile();
    if (picked.status === "canceled") {
      return { ok: false, canceled: true };
    }
    if (picked.status === "error") {
      return { ok: false, message: picked.message };
    }
    const current = new Date();
    const outcome = readCalendarBytes(picked.bytes, current, false);
    if (!outcome.ok) {
      return { ok: false, message: outcome.message };
    }
    // A file adds to a timetable that came from files (e.g. one month at a time); after a link,
    // it starts afresh.
    const previous = latest.current?.source.kind === "file" ? latest.current.lessons : [];
    setUpdateError(null);
    keep({
      userId,
      source: { kind: "file", name: picked.name },
      updatedAt: Date.now(),
      lessons: mergeLessons(previous, outcome.lessons),
    });
    return { ok: true };
  }, [keep, userId]);

  const remove = useCallback(() => {
    setUpdateError(null);
    keep(null);
  }, [keep]);

  const updateNow = useCallback(() => update(true), [update]);

  return { timetable, now, isUpdating, updateError, addFromLink, addFromFile, updateNow, remove };
}
