import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";

import { strings } from "@/lib/i18n/strings";

import { dateKey, needsRefresh } from "./menu";
import { readCachedMenu, saveMenu, type CachedMenu } from "./menu-cache";
import { fetchMenu } from "./openmensa-api";
import { mensaStrings } from "./strings";

// After a failed load, wait this long before trying again by itself (pulling down always
// tries at once), so a phone without signal doesn't ask every minute.
const RETRY_AFTER_FAILURE_MS = 5 * 60 * 1000;

// The Mensa menu for the tab: the saved one at once, a fresh one when it's an hour old or from
// yesterday. Checked when the tab opens, when the app comes back and every minute while the tab
// is open (which also moves "Today" along and switches to tomorrow after lunch).
export function useMensaMenu() {
  const [menu, setMenu] = useState<CachedMenu | null>(() => readCachedMenu());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  // Only read and written inside the loaders below, never while rendering.
  const latestMenu = useRef(menu);
  const isFetching = useRef(false);
  const lastFailure = useRef(0);

  const load = useCallback(async (force: boolean) => {
    const current = new Date();
    setNow(current);
    if (isFetching.current) return;
    if (!force && !needsRefresh(latestMenu.current?.fetchedAt ?? null, current)) return;
    if (!force && current.getTime() - lastFailure.current < RETRY_AFTER_FAILURE_MS) return;

    isFetching.current = true;
    setIsLoading(true);
    try {
      const fresh: CachedMenu = { days: await fetchMenu(dateKey(current)), fetchedAt: new Date() };
      saveMenu(fresh);
      latestMenu.current = fresh;
      setMenu(fresh);
      setError(null);
    } catch {
      // The saved menu (if any) stays on screen; the error line says it may be old.
      lastFailure.current = Date.now();
      setError(strings(mensaStrings).loadError);
    } finally {
      isFetching.current = false;
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(false);
      const timer = setInterval(() => load(false), 60 * 1000);
      const listener = AppState.addEventListener("change", (appState) => {
        if (appState === "active") load(false);
      });
      return () => {
        clearInterval(timer);
        listener.remove();
      };
    }, [load]),
  );

  const refresh = useCallback(() => load(true), [load]);

  return { days: menu?.days ?? [], fetchedAt: menu?.fetchedAt ?? null, isLoading, error, now, refresh };
}
