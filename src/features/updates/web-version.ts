// How the web version (iPhones until the iOS app) notices that a newer copy of itself is on
// GitHub Pages (#114). A browser tab, and even more the home-screen web app, keeps running the
// code it was opened with until it's reloaded, so without this people only got a new version by
// closing and reopening it.
//
// `expo export` names each script after its content (`index-<hash>.js`) and `index.html` lists
// the ones every page starts with. Each screen has a script of its own, loaded when it's first
// opened, and the starting scripts name them, so any change to the app gives them new names. If
// the newest `index.html` names a script the running page doesn't have, the app has changed. A
// deploy that only changes the download page or the docs keeps the same names, so it doesn't
// ask anyone to reload (checked: the same code exports to the same names every time).

// Shortly after start: a page that came from the browser's cache may already be out of date.
export const WEB_FIRST_CHECK_AFTER_MS = 10 * 1000;
// While the page stays open. `index.html` is a small file, so this costs next to nothing.
export const WEB_CHECK_EVERY_MS = 10 * 60 * 1000;
// Coming back to the tab or the home-screen app is when people should hear about a new version,
// but switching back and forth quickly shouldn't ask every time.
export const WEB_MIN_BETWEEN_CHECKS_MS = 60 * 1000;

// A script of the app as it appears in `index.html`: `/uni-radar/app/_expo/static/js/web/index-<hash>.js`.
const SCRIPT_FILE = /[^"'\s]*\/_expo\/static\/js\/web\/[^"'\s]+\.js/g;

// The app's script files named in a piece of HTML, sorted, each once.
export function scriptFiles(html: string): string[] {
  return [...new Set(html.match(SCRIPT_FILE) ?? [])].sort();
}

// True when the newest `index.html` starts with a script the running page doesn't have. `running`
// may also hold screens' scripts loaded since; they don't count. An answer without any of the
// app's scripts (an error page, a half-finished deploy) says nothing about a new version.
export function isNewBuild(running: string[], served: string[]): boolean {
  if (running.length === 0) {
    return false;
  }
  return served.some((file) => !running.includes(file));
}

// Where the app's `index.html` lives, read from where its scripts live: `/uni-radar/app/` on
// GitHub Pages. Null when the scripts aren't files (the development server).
export function appRoot(running: string[]): string | null {
  const first = running[0];
  if (first === undefined) {
    return null;
  }
  return first.slice(0, first.indexOf("/_expo/") + 1);
}

// Whether the page's address is the app's own address (with or without the final slash).
export function isAppRoot(pathname: string, root: string): boolean {
  return pathname.replace(/\/$/, "") === root.replace(/\/$/, "");
}
