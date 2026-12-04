// Opens Apple's Shortcuts app from the web version, or its App Store page when it isn't
// installed (some people deleted it; it's free from Apple).
//
// A web page can't ask whether an app is installed. So it tries the app's URL scheme: if the
// app opens, Safari goes to the background and the page becomes hidden; if the page is still
// visible a moment later, nothing opened and the App Store page is shown instead.
export const SHORTCUTS_APP_URL = "shortcuts://";
export const SHORTCUTS_APP_STORE_URL = "https://apps.apple.com/app/shortcuts/id915249334";

// Long enough for iOS to switch apps, short enough not to feel broken.
const FALLBACK_DELAY_MS = 1500;

export function openShortcutsApp(): void {
  let didLeave = false;
  const onVisibilityChange = () => {
    if (document.hidden) {
      didLeave = true;
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  window.location.href = SHORTCUTS_APP_URL;

  setTimeout(() => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (!didLeave && !document.hidden) {
      window.location.href = SHORTCUTS_APP_STORE_URL;
    }
  }, FALLBACK_DELAY_MS);
}
