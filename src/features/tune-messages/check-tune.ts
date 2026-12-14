// Reading the TUNE feed and acting on what's new (#333). Used by the Wallet, by the app coming
// back to the front, and by the background check (tune-task.ts), so the same rules apply
// everywhere: each message notifies once, and TUNE is asked at most every few minutes.
import { strings } from "@/lib/i18n/strings";
import { withTimeout } from "@/lib/with-timeout";

import { summaryLine, tuneStrings } from "./strings";
import { startTuneChecks, stopTuneChecks } from "./tune-background";
import { feedLink, MAX_FEED_CHARS, noticesFor, parseFeed, rememberSeen, unseenMessages, type TuneMessage } from "./tune-feed";
import { askNoticePermission, dismissNotices, showNotices } from "./tune-notify";
import { loadTune, saveTune, type CheckProblem, type StoredTune } from "./tune-storage";

// A phone without signal shouldn't keep a spinner (or a background run) going for long.
const READ_TIMEOUT_MS = 20 * 1000;

export type ReadResult = { ok: true; messages: TuneMessage[] } | { ok: false; problem: CheckProblem };

// Reads the feed straight from the phone. Nothing goes through our server, and the link is never
// logged: it works like a password.
async function readFeed(url: string): Promise<ReadResult> {
  let response: Response;
  try {
    response = await withTimeout(
      fetch(url, { headers: { Accept: "application/rss+xml, application/xml, text/xml, */*" } }),
      READ_TIMEOUT_MS,
      "timeout",
    );
  } catch {
    return { ok: false, problem: "offline" };
  }
  // 4xx: TUNE knows the link and says no (a renewed link). 5xx: TUNE is having a moment.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, problem: "refused" };
  }
  if (!response.ok) {
    return { ok: false, problem: "offline" };
  }
  let text: string;
  try {
    text = await withTimeout(response.text(), READ_TIMEOUT_MS, "timeout");
  } catch {
    return { ok: false, problem: "offline" };
  }
  // Not a feed: most likely TUNE's sign-in page, which it shows for a link that no longer works.
  const messages = text.length > MAX_FEED_CHARS ? null : parseFeed(text);
  return messages === null ? { ok: false, problem: "refused" } : { ok: true, messages };
}

function noticeWords() {
  const s = strings(tuneStrings);
  return {
    noticeTitle: s.noticeTitle,
    manyNew: s.manyNew,
    summaryLine: (summary: Parameters<typeof summaryLine>[0]) => summaryLine(summary, s),
  };
}

// One check at a time: the Wallet, the app coming back and a background run can all start one
// at once, and two side by side could notify about the same message twice.
let running: Promise<void> | null = null;
const JUST_TRIED_MS = 5 * 1000;

// Reads the feed if the last try is at least `minAgeMs` old, saves the messages and notifies
// about new ones (if the switch is on). Does nothing without a feed. Never throws.
export function checkTuneMessages(minAgeMs: number): Promise<void> {
  if (running !== null) {
    // "Check now" during a quiet check that may have skipped reading: read once that's done,
    // unless it just did.
    return minAgeMs === 0 ? running.then(() => checkTuneMessages(JUST_TRIED_MS)) : running;
  }
  running = check(minAgeMs).finally(() => {
    running = null;
  });
  return running;
}


async function check(minAgeMs: number): Promise<void> {
  try {
    const stored = loadTune();
    if (stored === null || Date.now() - stored.triedAt < minAgeMs) {
      return;
    }
    const result = await readFeed(stored.url);
    // Removed, or replaced by another link, while this was loading: that wins.
    const latest = loadTune();
    if (latest === null || latest.url !== stored.url) {
      return;
    }
    const now = Date.now();
    if (!result.ok) {
      saveTune({ ...latest, triedAt: now, problem: result.problem });
      return;
    }
    const fresh = unseenMessages(result.messages, latest.seenIds);
    saveTune({
      ...latest,
      messages: result.messages,
      seenIds: rememberSeen(latest.seenIds, result.messages),
      checkedAt: now,
      triedAt: now,
      problem: null,
    });
    if (latest.notify) {
      await showNotices(noticesFor(fresh, noticeWords()));
    }
  } catch {
    // The next check tries again; the saved messages stay.
  }
}

// What adding a feed reports back to the sheet: done, or what went wrong (shown under the field).
export type AddResult = { ok: true } | { ok: false; message: string };

// Adding the pasted link: it's read once at once (so a wrong link is caught here, not later),
// and the messages already in it count as seen, so adding it doesn't set off a burst of old
// notifications. Then the background check starts, and the phone asks for notification
// permission if it hasn't been given yet.
export async function addTuneFeed(userId: string, input: string): Promise<AddResult> {
  const s = strings(tuneStrings);
  const url = feedLink(input);
  if (url === null) {
    return { ok: false, message: s.notALink };
  }
  const result = await readFeed(url);
  if (!result.ok) {
    return { ok: false, message: result.problem === "refused" ? s.notAFeed : s.linkFailed };
  }
  const now = Date.now();
  const stored: StoredTune = {
    userId,
    url,
    notify: true,
    messages: result.messages,
    seenIds: rememberSeen([], result.messages),
    checkedAt: now,
    triedAt: now,
    problem: null,
  };
  saveTune(stored);
  await applyNotify(true);
  return { ok: true };
}

// The background check only runs while notifications are wanted: without them, opening the
// Wallet reads the feed anyway.
async function applyNotify(notify: boolean): Promise<void> {
  try {
    if (notify) {
      await askNoticePermission();
      await startTuneChecks();
    } else {
      await stopTuneChecks();
    }
  } catch {
    // Saved anyway; the next app start tries again (use-tune-upkeep.ts).
  }
}

export async function setTuneNotify(notify: boolean): Promise<void> {
  const stored = loadTune();
  if (stored === null) return;
  saveTune({ ...stored, notify });
  await applyNotify(notify);
}

// The app start and every return to the app: makes sure the background check matches the switch
// (an update or a reinstall may have dropped it). `userId` null: signed out.
export async function keepTuneChecks(userId: string | null): Promise<void> {
  const stored = loadTune();
  try {
    if (stored !== null && stored.userId === userId && stored.notify) {
      await startTuneChecks();
    } else {
      await stopTuneChecks();
    }
  } catch {
    // Tried again on the next return to the app.
  }
}

// "Remove", signing out and deleting the account: the link, the messages and the background
// check go, and TUNE notifications still on screen are taken away.
export async function forgetTuneFeed(): Promise<void> {
  saveTune(null);
  await stopTuneChecks().catch(() => {});
  await dismissNotices().catch(() => {});
}
