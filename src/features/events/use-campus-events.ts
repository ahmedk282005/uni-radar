import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";

import { useSession } from "@/features/auth/SessionProvider";
import { strings } from "@/lib/i18n/strings";

import { buildGoing, NOBODY_GOING, withMyAnswer, type CampusEvent, type Going } from "./events";
import { fetchEvents, fetchGoing, fetchGoingCounts, importEvents, setGoing } from "./events-api";
import { eventStrings } from "./strings";

// Asking the server to read the calendar again: at most this often from one phone. The server
// itself reads it at most once an hour for everyone, so this only saves needless requests.
const IMPORT_EVERY_MS = 15 * 60 * 1000;
// While the events are open, who's going refreshes this often (and when the app comes back).
const REFRESH_EVERY_MS = 2 * 60 * 1000;

// The Events part of the Campus tab (#217): the list straight from the database, then a fresh
// read of the AStA's calendar in the background (the list reloads if it brought anything).
// "I'm going" changes the screen at once and goes back if saving fails.
export function useCampusEvents() {
  const { session } = useSession();
  const myId = session?.user.id ?? "";
  const [events, setEvents] = useState<CampusEvent[] | null>(null);
  const [going, setGoingMap] = useState<Map<string, Going>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  // Only the newest load may change the screen (an older, slower answer is thrown away).
  const latestLoad = useRef(0);
  const lastImport = useRef(0);
  // Events whose "I'm going" is being saved: a reload mustn't undo the tap meanwhile.
  const saving = useRef(new Set<string>());

  const loadFromDatabase = useCallback(async () => {
    const load = ++latestLoad.current;
    const current = new Date();
    try {
      const [nextEvents, rows, counts] = await Promise.all([
        fetchEvents(current),
        fetchGoing(),
        fetchGoingCounts(),
      ]);
      if (load !== latestLoad.current) return;
      const nextGoing = buildGoing(rows, counts, myId);
      setGoingMap((previous) => {
        // Keep what's on screen for events still being saved.
        for (const eventId of saving.current) {
          nextGoing.set(eventId, previous.get(eventId) ?? NOBODY_GOING);
        }
        return nextGoing;
      });
      setEvents(nextEvents);
      setNow(current);
      setError(null);
    } catch (e) {
      if (load !== latestLoad.current) return;
      setNow(current);
      setError(e instanceof Error ? e.message : strings(eventStrings).loadError);
    }
  }, [myId]);

  const load = useCallback(
    async (forceImport: boolean) => {
      const shouldImport = forceImport || Date.now() - lastImport.current > IMPORT_EVERY_MS;
      if (!shouldImport) {
        await loadFromDatabase();
        return;
      }
      lastImport.current = Date.now();
      const [, imported] = await Promise.all([loadFromDatabase(), importEvents()]);
      if (imported) {
        await loadFromDatabase();
      }
    },
    [loadFromDatabase],
  );

  useFocusEffect(
    useCallback(() => {
      load(false);
      const timer = setInterval(() => {
        if (AppState.currentState === "active") loadFromDatabase();
      }, REFRESH_EVERY_MS);
      const listener = AppState.addEventListener("change", (appState) => {
        if (appState === "active") load(false);
      });
      return () => {
        clearInterval(timer);
        listener.remove();
      };
    }, [load, loadFromDatabase]),
  );

  const refresh = useCallback(() => load(true), [load]);

  const toggleGoing = useCallback(
    async (eventId: string) => {
      if (saving.current.has(eventId)) return;
      const before = going.get(eventId) ?? NOBODY_GOING;
      const imGoing = !before.me;
      saving.current.add(eventId);
      setSaveError(null);
      setGoingMap((previous) => new Map(previous).set(eventId, withMyAnswer(before, imGoing)));
      try {
        await setGoing(eventId, imGoing);
        saving.current.delete(eventId);
      } catch (e) {
        saving.current.delete(eventId);
        setGoingMap((previous) => new Map(previous).set(eventId, before));
        setSaveError(e instanceof Error ? e.message : strings(eventStrings).saveError);
        // An event that's over or gone: show the list as it is now.
        loadFromDatabase();
      }
    },
    [going, loadFromDatabase],
  );

  return {
    events,
    going,
    error,
    saveError,
    now,
    isLoading: events === null && error === null,
    refresh,
    toggleGoing,
  };
}
