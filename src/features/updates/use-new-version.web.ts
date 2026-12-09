import { useEffect, useState } from "react";

import type { NewVersion } from "./use-new-version";
import {
  appRoot,
  isAppRoot,
  isNewBuild,
  scriptFiles,
  WEB_CHECK_EVERY_MS,
  WEB_FIRST_CHECK_AFTER_MS,
  WEB_MIN_BETWEEN_CHECKS_MS,
} from "./web-version";

// The app's scripts in the page: the ones it started with, plus screens' scripts loaded since.
function runningScripts(): string[] {
  return scriptFiles(
    Array.from(document.querySelectorAll("script[src]"), (script) => script.getAttribute("src") ?? "").join(" "),
  );
}
// `/uni-radar/app/` on GitHub Pages; null on the development server, which then never asks.
const APP_ROOT = appRoot(runningScripts());

// The web version's side of the update banner (#114): a newer copy of the app on GitHub Pages
// (see web-version.ts), or null. Same shape as the app's use-new-version.ts; `isSettled` is
// always true here (the web version never switches by itself).
export function useNewVersion(isBusy: boolean, isSettled: boolean): NewVersion | null {
  // The newest copy's scripts, while they differ from the running page's.
  const [newBuild, setNewBuild] = useState<string | null>(null);

  useEffect(() => {
    if (APP_ROOT === null) {
      return;
    }
    const root = APP_ROOT;
    let lastCheckAt = 0;
    let isChecking = false;
    const check = async () => {
      // A hidden tab has nobody to tell; it asks again when it's shown.
      if (isChecking || document.visibilityState !== "visible") {
        return;
      }
      isChecking = true;
      lastCheckAt = Date.now();
      try {
        // "no-cache" asks GitHub Pages even if the browser still has a copy, and keeps the answer,
        // so reloading afterwards opens this copy too.
        const response = await fetch(root, { cache: "no-cache" });
        if (response.ok) {
          const served = scriptFiles(await response.text());
          if (served.length > 0) {
            setNewBuild(isNewBuild(runningScripts(), served) ? served.join(" ") : null);
          }
        }
      } catch {
        // Offline: the next check tries again.
      } finally {
        isChecking = false;
      }
    };
    const onShow = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheckAt >= WEB_MIN_BETWEEN_CHECKS_MS) {
        check();
      }
    };
    const first = setTimeout(check, WEB_FIRST_CHECK_AFTER_MS);
    const every = setInterval(check, WEB_CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(first);
      clearInterval(every);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);

  if (newBuild === null || isBusy || !isSettled || APP_ROOT === null) {
    return null;
  }
  const root = APP_ROOT;
  return { id: newBuild, restart: async () => reloadInto(root) };
}

function reloadInto(root: string): boolean {
  if (isAppRoot(window.location.pathname, root)) {
    // A reload always asks the server for the page again.
    window.location.reload();
  } else {
    // Other screens' addresses are answered with a copy of the app (404.html), which GitHub's
    // servers may keep a few minutes longer than the app's own address, just checked. The radar
    // is a fine place to land after an update.
    window.location.replace(root);
  }
  return true;
}
