// Whether a newer app *install* exists than the one on this phone (#264).
//
// Updates over the air (use-app-updates.ts) only fit the install they were made for: a new APK or
// iPhone build starts a new line, and people on the older install never hear about it, because
// TestFlight doesn't prompt inside the app and an APK has no store. So the download page publishes
// `latest-version.json` with the newest installable version per platform, and the app compares.
//
// Version numbers (docs/DECISIONS.md, #112): every new install gets a new minor number (1.1.x →
// 1.2.0), every update a new patch number on the same minor. The running code's own number
// (Constants.expoConfig.version, which an update carries along) therefore always has the
// installed build's major.minor, so comparing major.minor is enough, and a newer build that's
// being tested (owner's phone) is never told to "update" to an older one.

import type { PhoneOs } from "@/lib/platform";

// On GitHub Pages next to the download page; bumped in the same push that makes a new build
// downloadable (release skill).
export const LATEST_VERSION_URL = "https://ahmedk282005.github.io/uni-radar/latest-version.json";

// Where each phone gets the new install: the download page for the APK, the TestFlight public
// link for iPhones (opens TestFlight on the app, with its Update button).
export const INSTALL_URL: Record<PhoneOs, string> = {
  android: "https://ahmedk282005.github.io/uni-radar/",
  ios: "https://testflight.apple.com/join/fPuPrEjT",
};

// Asking costs one tiny request; once an hour is plenty, since new installs come out every few days.
export const INSTALL_CHECK_EVERY_MS = 60 * 60 * 1000;

type MajorMinor = [number, number];

function majorMinor(version: string): MajorMinor | null {
  const match = /^(\d+)\.(\d+)(?:\.\d+)?$/.exec(version.trim());
  return match === null ? null : [Number(match[1]), Number(match[2])];
}

// The newest installable version for this phone from `latest-version.json`, or null when the
// answer doesn't have one in the expected shape (then nobody is bothered).
export function latestFor(json: unknown, os: PhoneOs): string | null {
  if (typeof json !== "object" || json === null) {
    return null;
  }
  const entry = (json as Record<string, unknown>)[os];
  if (typeof entry !== "object" || entry === null) {
    return null;
  }
  const version = (entry as Record<string, unknown>).version;
  return typeof version === "string" && majorMinor(version) !== null ? version.trim() : null;
}

// True when `latest` is a newer install than the one `running` belongs to.
export function isNewerInstall(running: string, latest: string): boolean {
  const have = majorMinor(running);
  const newest = majorMinor(latest);
  if (have === null || newest === null) {
    return false;
  }
  return newest[0] > have[0] || (newest[0] === have[0] && newest[1] > have[1]);
}
