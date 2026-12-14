import { setLanguageForTests, strings } from "@/lib/i18n/strings";

import { summaryLine, tuneStrings } from "./strings";
import {
  decodeEntities,
  feedLink,
  isTuneLink,
  MAX_KEPT_MESSAGES,
  MAX_SEEN_IDS,
  messageRows,
  noticesFor,
  parseFeed,
  parseRssDate,
  rememberSeen,
  summarize,
  unseenMessages,
  type TuneMessage,
} from "./tune-feed";

// Made up, but shaped like TUNE's real feed (HISinOne, Dec 2026): double spaces where a field is
// empty, "am -" without a date, ":443" in the links, &amp; in the links.
const EXAM_LINK =
  "https://tune.tuhh.de:443/qisserver/pages/cm/exa/enrollment/info/start.xhtml?_flowId=searchOwnEnrollmentInfo-flow&amp;_semesterTab=2026_31";

function item(guid: string, title: string, date: string, pubDate: string): string {
  return `
    <item>
      <title>${title}</title>
      <link>${EXAM_LINK}</link>
      <pubDate>${pubDate}</pubDate>
      <guid isPermaLink="false">${guid}</guid>
      <dc:date>${date}</dc:date>
    </item>`;
}

const ESSAY =
  "Für die Prüfung  p1234 - Beispielmodul: Wissenschaftliches Schreiben, mit Übungen, Schriftliche Ausarbeitung  zu Semester Winter 2026/27 ( 1 ) am - von - Uhr bis - Uhr in  bei Erika Musterfrau (Prüfer/-in) liegt ein neuer Status vor.";
const EXAM =
  "Für die Prüfung  p9999-2025 - Rechnernetze [E-Prüfung in Raum X-1.234], Klausur  zu Semester Winter 2026/27 ( 1 ) am 01.03.2027 von - Uhr bis - Uhr in  bei Max Mustermann (Prüfer/-in), Lisa Beispiel (Zweitprüfer/-in) liegt ein neuer Status vor.";

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" version="2.0">
  <channel>
    <title>Technische Universität Hamburg - Persönliche Meldungen</title>
    <link>https://tune.tuhh.de:443</link>
    <description>Meine Persönlichen Meldungen als Feed.</description>
    <image><title>Logo</title><url>https://tune.tuhh.de:443/logo.gif</url><link>https://tune.tuhh.de:443</link></image>
    ${item("aaaaaaaa-0000-4000-8000-000000000003", ESSAY, "2026-12-14T18:07:02Z", "Mon, 14 Dec 2026 18:07:02 GMT")}
    ${item("aaaaaaaa-0000-4000-8000-000000000002", ESSAY, "2026-12-14T18:05:26Z", "Mon, 14 Dec 2026 18:05:26 GMT")}
    ${item("aaaaaaaa-0000-4000-8000-000000000001", EXAM, "2026-12-09T16:19:53Z", "Wed, 09 Dec 2026 16:19:53 GMT")}
  </channel>
</rss>`;

beforeEach(() => setLanguageForTests("en"));

describe("feedLink", () => {
  it("keeps a TUNE link, with or without :443", () => {
    expect(feedLink("https://tune.tuhh.de/qisserver/feed?token=abc")).toBe("https://tune.tuhh.de/qisserver/feed?token=abc");
    expect(feedLink("https://tune.tuhh.de:443/qisserver/feed?x=1")).toBe("https://tune.tuhh.de:443/qisserver/feed?x=1");
  });

  it("forgives spaces and line breaks from copying, and feed://", () => {
    expect(feedLink("  https://tune.tuhh.de/qisserver/\nfeed?token=abc \n")).toBe("https://tune.tuhh.de/qisserver/feed?token=abc");
    expect(feedLink("feed://tune.tuhh.de/qisserver/feed")).toBe("https://tune.tuhh.de/qisserver/feed");
  });

  it("refuses anything that isn't https on tune.tuhh.de", () => {
    expect(feedLink("http://tune.tuhh.de/feed")).toBeNull();
    expect(feedLink("https://tune.tuhh.de.example.com/feed")).toBeNull();
    expect(feedLink("https://example.com/?u=https://tune.tuhh.de/")).toBeNull();
    expect(feedLink("https://evil.example/@tune.tuhh.de")).toBeNull();
    expect(feedLink("tune.tuhh.de/feed")).toBeNull();
    expect(feedLink("")).toBeNull();
  });

  it("only opens message links into TUNE", () => {
    expect(isTuneLink("https://tune.tuhh.de")).toBe(true);
    expect(isTuneLink("javascript:alert(1)")).toBe(false);
    expect(isTuneLink("https://tune.tuhh.dev/")).toBe(false);
  });
});

describe("parseFeed", () => {
  it("reads the messages, newest first, with TUNE's links decoded", () => {
    const messages = parseFeed(FEED);
    expect(messages).toHaveLength(3);
    expect(messages?.[0]).toEqual({
      id: "aaaaaaaa-0000-4000-8000-000000000003",
      title: ESSAY.replace(/\s+/g, " "),
      link: "https://tune.tuhh.de:443/qisserver/pages/cm/exa/enrollment/info/start.xhtml?_flowId=searchOwnEnrollmentInfo-flow&_semesterTab=2026_31",
      at: Date.UTC(2026, 11, 14, 18, 7, 2),
    });
    expect(messages?.map((m) => m.id.slice(-1))).toEqual(["3", "2", "1"]);
  });

  it("isn't fooled by the channel's own title and link", () => {
    expect(parseFeed(FEED)?.some((m) => m.title.includes("Persönliche Meldungen"))).toBe(false);
  });

  it("says null for something that isn't a feed (TUNE's sign-in page)", () => {
    expect(parseFeed("<!DOCTYPE html><html><body><form>Anmelden</form></body></html>")).toBeNull();
    expect(parseFeed("")).toBeNull();
  });

  it("is fine with an empty feed", () => {
    expect(parseFeed('<rss version="2.0"><channel><title>x</title></channel></rss>')).toEqual([]);
  });

  it("drops links that don't go to TUNE, keeps the message", () => {
    const feed = `<rss><channel><item><title>Hallo</title><link>https://example.com/x</link><guid>g1</guid></item></channel></rss>`;
    expect(parseFeed(feed)).toEqual([{ id: "g1", title: "Hallo", link: null, at: null }]);
  });

  it("reads CDATA, falls back to pubDate and makes up an id without a guid", () => {
    const feed = `<rss><channel><item><title><![CDATA[Neue <b>Nachricht</b> & mehr]]></title>
      <pubDate>Tue, 01 Dec 2026 09:00:00 +0100</pubDate></item></channel></rss>`;
    const [message] = parseFeed(feed) ?? [];
    expect(message.title).toBe("Neue <b>Nachricht</b> & mehr");
    expect(message.at).toBe(Date.UTC(2026, 11, 1, 8, 0, 0));
    expect(message.id).toBe(`Neue <b>Nachricht</b> & mehr|${Date.UTC(2026, 11, 1, 8, 0, 0)}`);
  });

  it("keeps each guid once and at most MAX_KEPT_MESSAGES", () => {
    const many = Array.from({ length: MAX_KEPT_MESSAGES + 5 }, (_, i) =>
      item(`g${i}`, `Meldung ${i}`, `2026-12-${String((i % 28) + 1).padStart(2, "0")}T10:00:00Z`, ""),
    ).join("");
    const doubled = `<rss><channel>${many}${item("g0", "Meldung 0", "2026-12-01T10:00:00Z", "")}</channel></rss>`;
    const messages = parseFeed(doubled) ?? [];
    expect(messages).toHaveLength(MAX_KEPT_MESSAGES);
    expect(new Set(messages.map((m) => m.id)).size).toBe(MAX_KEPT_MESSAGES);
  });
});

describe("decodeEntities and parseRssDate", () => {
  it("decodes named and numbered entities", () => {
    expect(decodeEntities("a &amp; b &lt;c&gt; &quot;d&quot; &#252; &#xFC; &unknown;")).toBe('a & b <c> "d" ü ü &unknown;');
  });

  it("reads RFC 822 dates with GMT or an offset", () => {
    expect(parseRssDate("Mon, 14 Dec 2026 21:57:34 GMT")).toBe(Date.UTC(2026, 11, 14, 21, 57, 34));
    expect(parseRssDate("14 Dec 2026 22:57 +0100")).toBe(Date.UTC(2026, 11, 14, 21, 57, 0));
    expect(parseRssDate("someday")).toBeNull();
  });
});

describe("summarize", () => {
  it("picks the exam, its kind and date out of a status message", () => {
    expect(summarize(EXAM)).toEqual({
      kind: "exam-status",
      exam: "Rechnernetze [E-Prüfung in Raum X-1.234]",
      examType: "Klausur",
      date: "01.03.2027",
    });
  });

  it("keeps commas inside the exam's name, and no date for 'am -'", () => {
    expect(summarize(ESSAY)).toEqual({
      kind: "exam-status",
      exam: "Beispielmodul: Wissenschaftliches Schreiben, mit Übungen",
      examType: "Schriftliche Ausarbeitung",
      date: null,
    });
  });

  it("leaves other messages as TUNE wrote them", () => {
    expect(summarize("Ihre  Rückmeldung  ist eingegangen.")).toEqual({ kind: "other", text: "Ihre Rückmeldung ist eingegangen." });
    expect(summarize("For the examination X there is a new status.")).toEqual({
      kind: "other",
      text: "For the examination X there is a new status.",
    });
  });
});

function message(id: string, title: string, at: number | null): TuneMessage {
  return { id, title, link: null, at };
}

describe("messageRows", () => {
  it("makes one row per title, newest first, counting the rest", () => {
    const rows = messageRows([message("a", "X", 1), message("b", "Y", 3), message("c", "X", 2)]);
    expect(rows.map((row) => [row.message.id, row.count])).toEqual([
      ["b", 1],
      ["c", 2],
    ]);
  });
});

describe("unseenMessages and rememberSeen", () => {
  it("finds messages not notified about yet", () => {
    const messages = [message("a", "X", 3), message("b", "Y", 2)];
    expect(unseenMessages(messages, ["b"]).map((m) => m.id)).toEqual(["a"]);
  });

  it("remembers the feed's ids first and forgets the oldest beyond the limit", () => {
    const old = Array.from({ length: MAX_SEEN_IDS }, (_, i) => `old${i}`);
    const seen = rememberSeen(old, [message("new", "X", 1), message("old0", "Y", 0)]);
    expect(seen.slice(0, 3)).toEqual(["new", "old0", "old1"]);
    expect(seen).toHaveLength(MAX_SEEN_IDS);
  });
});

describe("noticesFor", () => {
  function words() {
    const s = strings(tuneStrings);
    return { noticeTitle: s.noticeTitle, manyNew: s.manyNew, summaryLine: (sum: ReturnType<typeof summarize>) => summaryLine(sum, s) };
  }

  it("is nothing when nothing is new", () => {
    expect(noticesFor([], words())).toEqual([]);
  });

  it("gives one notification per new message, oldest first, with a short line", () => {
    const notices = noticesFor([message("g-2", EXAM, 2), message("g/1", "Hallo", 1)], words());
    expect(notices).toEqual([
      { id: "tune-g1", title: "TUNE", body: "Hallo" },
      { id: "tune-g-2", title: "TUNE", body: "New status: Rechnernetze [E-Prüfung in Raum X-1.234] (Klausur)" },
    ]);
  });

  it("gives one notification for a pile of new ones", () => {
    const fresh = [1, 2, 3, 4, 5].map((n) => message(`m${n}`, n === 5 ? ESSAY : `Meldung ${n}`, n));
    const notices = noticesFor(fresh, words());
    expect(notices).toHaveLength(1);
    expect(notices[0].title).toBe("5 new messages in TUNE");
    expect(notices[0].body).toBe("New status: Beispielmodul: Wissenschaftliches Schreiben, mit Übungen (Schriftliche Ausarbeitung)");
    expect(notices[0].id).toBe("tune-batch-m5");
  });

  it("speaks German too", () => {
    setLanguageForTests("de");
    expect(noticesFor([message("x", EXAM, 1)], words())[0].body).toBe(
      "Neuer Status: Rechnernetze [E-Prüfung in Raum X-1.234] (Klausur)",
    );
  });
});
