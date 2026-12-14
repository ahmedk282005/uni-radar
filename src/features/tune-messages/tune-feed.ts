// TUNE's personal messages feed (#333): the pure parts, kept apart from fetch, storage and
// notifications so they can be tested.
//
// TUNE (HISinOne) offers every student their "Persönliche Meldungen" as an RSS feed behind a
// private link. RSS is a plain XML list: one <item> per message, with a title, a link back into
// TUNE, a date and a <guid> that never changes. The phone reads it straight from tune.tuhh.de;
// our server never sees the link or the messages.

// The only host the app reads a feed from or opens a message link on. A pasted link anywhere
// else is refused: the feed is TUNE's, and a link that looks like TUNE but isn't shouldn't get
// the phone to fetch or open anything.
const TUNE_LINK = /^https:\/\/tune\.tuhh\.de(?::443)?(?:[/?#]|$)/i;

// A feed bigger than this isn't TUNE's message list (a year of messages is well under 1 MB).
export const MAX_FEED_CHARS = 5 * 1024 * 1024;
// How many messages the Wallet keeps (newest first).
export const MAX_KEPT_MESSAGES = 50;
// How many message ids are remembered as already notified about. More than TUNE ever lists, so
// an old message that drops out of the feed and comes back can't notify twice.
export const MAX_SEEN_IDS = 300;
// More new messages than this at once (the first check after a long time offline) become one
// notification instead of one each.
export const MAX_SINGLE_NOTICES = 3;

export type TuneMessage = {
  // TUNE's <guid>: the same message keeps it, so it's what "already notified" remembers.
  id: string;
  title: string;
  // Where the message leads in TUNE (opens in the browser), or null if it has none.
  link: string | null;
  // When TUNE posted it (ms), or null if the feed didn't say.
  at: number | null;
};

// ---------------------------------------------------------------------------
// The link someone pastes
// ---------------------------------------------------------------------------

// The pasted text → the feed link to keep, or null if it isn't a TUNE link. Copying from a
// browser can add spaces or a line break; feed readers' "feed://" means https.
export function feedLink(input: string): string | null {
  const link = input
    .trim()
    .replace(/\s+/g, "")
    .replace(/^feed:\/\//i, "https://")
    .replace(/^feed:https:\/\//i, "https://");
  return isTuneLink(link) ? link : null;
}

export function isTuneLink(link: string): boolean {
  return TUNE_LINK.test(link);
}

// ---------------------------------------------------------------------------
// Reading the feed
// ---------------------------------------------------------------------------

const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

// "&amp;" → "&", "&#252;" → "ü". Unknown names stay as they are.
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const value = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : whole;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? whole;
  });
}

// The text inside <tag>…</tag> in one item: CDATA unwrapped, entities decoded, runs of spaces and
// line breaks made one space (TUNE's titles have double spaces where a field is empty).
function textOf(itemXml: string, tag: string): string | null {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i").exec(itemXml);
  if (match === null) {
    return null;
  }
  const raw = match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const text = decodeEntities(raw).replace(/\s+/g, " ").trim();
  return text === "" ? null : text;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// RSS dates look like "Mon, 14 Dec 2026 18:07:02 GMT" (RFC 822). Read by hand: phones' Date
// parsing only promises to understand the ISO form.
export function parseRssDate(text: string): number | null {
  const match = /(\d{1,2}) ([a-z]{3}) (\d{4}) (\d{2}):(\d{2})(?::(\d{2}))? ?(GMT|UTC?|Z|[+-]\d{4})?/i.exec(text);
  if (match === null) {
    return null;
  }
  const month = MONTHS.indexOf(match[2].toLowerCase());
  if (month < 0) {
    return null;
  }
  const utc = Date.UTC(Number(match[3]), month, Number(match[1]), Number(match[4]), Number(match[5]), Number(match[6] ?? 0));
  const zone = match[7] ?? "GMT";
  if (/^[+-]\d{4}$/.test(zone)) {
    const sign = zone[0] === "-" ? -1 : 1;
    const offsetMinutes = Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3, 5));
    return utc - sign * offsetMinutes * 60 * 1000;
  }
  return utc;
}

// "2026-12-14T18:07:02Z" (the feed's dc:date), or null if it isn't one.
function parseIsoDate(text: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(text)) {
    return null;
  }
  const ms = Date.parse(text);
  return Number.isFinite(ms) ? ms : null;
}

// Newest first; messages without a date last, in the feed's order.
function byNewest(a: TuneMessage, b: TuneMessage): number {
  return (b.at ?? -Infinity) - (a.at ?? -Infinity);
}

// The feed's text → its messages, newest first (at most MAX_KEPT_MESSAGES), or null if it isn't
// an RSS feed at all (for example TUNE's sign-in page, when the link no longer works).
export function parseFeed(xml: string): TuneMessage[] | null {
  if (xml.length > MAX_FEED_CHARS || !/<rss[\s>]/i.test(xml) || !/<channel[\s>]/i.test(xml)) {
    return null;
  }
  const messages: TuneMessage[] = [];
  const seen = new Set<string>();
  const items = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;
  for (let match = items.exec(xml); match !== null; match = items.exec(xml)) {
    const item = match[1];
    const title = textOf(item, "title");
    if (title === null) {
      continue;
    }
    const link = textOf(item, "link");
    const isoDate = textOf(item, "dc:date");
    const rssDate = textOf(item, "pubDate");
    const at = (isoDate === null ? null : parseIsoDate(isoDate)) ?? (rssDate === null ? null : parseRssDate(rssDate));
    // Without a guid, the title and date together stand in for one.
    const id = textOf(item, "guid") ?? `${title}|${at ?? ""}`;
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    messages.push({ id, title, link: link !== null && isTuneLink(link) ? link : null, at });
  }
  return messages.sort(byNewest).slice(0, MAX_KEPT_MESSAGES);
}

// ---------------------------------------------------------------------------
// Making a message short enough for a row or a notification
// ---------------------------------------------------------------------------

export type MessageSummary =
  // "Für die Prüfung p1234 - Rechnernetze, Klausur zu Semester … am 01.03.2027 … liegt ein
  // neuer Status vor." → Rechnernetze · Klausur · 01.03.2027. TUNE's own words for the kind
  // of exam (Klausur, Hausarbeit, …) stay as they are, also in English.
  | { kind: "exam-status"; exam: string; examType: string; date: string | null }
  // Anything else: TUNE's text as it is.
  | { kind: "other"; text: string };

// TUNE in German. Accounts set to English may get other wording; those show as they are.
const EXAM_STATUS = /^Für die Prüfung \S+ - (.+), ([^,]+?) zu Semester (.*?) ?liegt ein neuer Status vor\.?$/;

export function summarize(title: string): MessageSummary {
  const text = title.replace(/\s+/g, " ").trim();
  const match = EXAM_STATUS.exec(text);
  if (match === null) {
    return { kind: "other", text };
  }
  // "am 01.03.2027" is the exam's date; "am -" means TUNE has none yet.
  const date = / am (\d{1,2}\.\d{1,2}\.\d{4})\b/.exec(` ${match[3]}`)?.[1] ?? null;
  return { kind: "exam-status", exam: match[1].trim(), examType: match[2].trim(), date };
}

// ---------------------------------------------------------------------------
// The list on the Wallet
// ---------------------------------------------------------------------------

export type MessageRow = {
  // The newest message with this title.
  message: TuneMessage;
  // How many messages had this exact title (TUNE sends one per status change, often several
  // within minutes for the same exam).
  count: number;
};

// One row per title, newest first: four "new status" messages for the same exam are one row.
export function messageRows(messages: readonly TuneMessage[]): MessageRow[] {
  const rows: MessageRow[] = [];
  const byTitle = new Map<string, MessageRow>();
  for (const message of [...messages].sort(byNewest)) {
    const row = byTitle.get(message.title);
    if (row === undefined) {
      const added = { message, count: 1 };
      byTitle.set(message.title, added);
      rows.push(added);
    } else {
      row.count += 1;
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// What to notify about
// ---------------------------------------------------------------------------

// The messages not notified about yet, newest first.
export function unseenMessages(messages: readonly TuneMessage[], seenIds: readonly string[]): TuneMessage[] {
  const seen = new Set(seenIds);
  return messages.filter((message) => !seen.has(message.id));
}

// The remembered ids after this check: the feed's ids first, then older remembered ones, capped.
export function rememberSeen(seenIds: readonly string[], messages: readonly TuneMessage[]): string[] {
  const ids = messages.map((message) => message.id);
  const known = new Set(ids);
  return [...ids, ...seenIds.filter((id) => !known.has(id))].slice(0, MAX_SEEN_IDS);
}

export type Notice = {
  // Also the notification's identifier: the same message replaces rather than repeats.
  id: string;
  title: string;
  body: string;
};

type NoticeWords = {
  noticeTitle: string;
  manyNew: (count: number) => string;
  summaryLine: (summary: MessageSummary) => string;
};

// A notification id from a guid: only plain characters, not too long.
function noticeId(messageId: string): string {
  return `tune-${messageId.replace(/[^A-Za-z0-9-]/g, "").slice(0, 64) || "message"}`;
}

// New messages → the notifications to show: one each, or one for all of them when there are
// more than MAX_SINGLE_NOTICES (oldest first, so the newest ends up on top).
export function noticesFor(fresh: readonly TuneMessage[], words: NoticeWords): Notice[] {
  if (fresh.length === 0) {
    return [];
  }
  const newestFirst = [...fresh].sort(byNewest);
  if (newestFirst.length > MAX_SINGLE_NOTICES) {
    const newest = newestFirst[0];
    return [
      {
        id: noticeId(`batch-${newest.id}`),
        title: words.manyNew(newestFirst.length),
        body: words.summaryLine(summarize(newest.title)),
      },
    ];
  }
  return newestFirst
    .reverse()
    .map((message) => ({ id: noticeId(message.id), title: words.noticeTitle, body: words.summaryLine(summarize(message.title)) }));
}
