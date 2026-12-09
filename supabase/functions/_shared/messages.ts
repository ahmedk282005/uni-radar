// What notifications say (#24–#26). Plain functions without imports, so the app's unit tests
// (Jest) check them too (messages.test.ts next to this file). Never put a location in a message.

// TUHH is in Hamburg: times in notifications are German time, whatever the server's clock says.
const TIME_ZONE = "Europe/Berlin";

const MINUTE_MS = 60 * 1000;

export type NotificationText = { title: string; body: string };

// The languages notifications are written in (#155): the app's own two. Each phone says which one
// it wants when it registers for notifications (private.push_tokens.language); anything else
// counts as English. Every message function below takes the language last, English by default.
export type MessageLanguage = "en" | "de";

export function messageLanguage(value: unknown): MessageLanguage {
  return value === "de" ? "de" : "en";
}

// "09:05" in German time.
export function clockTime(at: Date): string {
  return new Intl.DateTimeFormat("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TIME_ZONE,
  }).format(at);
}

// "Jonas asked: Mensa at 12:30" / "Lerngruppe · Are you in?". An exact time rather than "in
// 20 min", because a notification is often read a while after it arrives.
export function planMessage(plan: {
  posterName: string;
  groupName: string;
  title: string;
  startsAt: Date;
  now: Date;
  language?: MessageLanguage;
}): NotificationText {
  // Posted for "Now" (or a minute or two late): the time would only be confusing.
  const isNow = plan.startsAt.getTime() - plan.now.getTime() < 2 * MINUTE_MS;
  if (plan.language === "de") {
    // "Jonas fragt: Mensa um 12:30" / "Lerngruppe · Bist du dabei?"
    const wann = isNow ? "jetzt" : `um ${clockTime(plan.startsAt)}`;
    return { title: `${plan.posterName} fragt: ${plan.title} ${wann}`, body: `${plan.groupName} · Bist du dabei?` };
  }
  const when = isNow ? "now" : `at ${clockTime(plan.startsAt)}`;
  return {
    title: `${plan.posterName} asked: ${plan.title} ${when}`,
    body: `${plan.groupName} · Are you in?`,
  };
}

// Plans are gone an hour after their time, and so is any notification still on its way.
export function planExpiry(startsAt: Date): Date {
  return new Date(startsAt.getTime() + 60 * MINUTE_MS);
}

// "Lena is at uni" / "You asked to hear when Lena arrives." Only that she arrived, never where;
// the second line reminds people why they get this (they may have forgotten the bell).
export function arrivalMessage(name: string, language: MessageLanguage = "en"): NotificationText {
  if (language === "de") {
    return { title: `${name} ist an der Uni`, body: `Du wolltest wissen, wann ${name} ankommt.` };
  }
  return { title: `${name} is at uni`, body: `You asked to hear when ${name} arrives.` };
}

// "Lena is at uni" is news for a while, not hours later on a phone that was off.
export function arrivalExpiry(now: Date): Date {
  return new Date(now.getTime() + 30 * MINUTE_MS);
}

// Quick pings (#26): a fixed choice, never free text (the app is not a chat). The app offers the
// same kinds (src/features/pings/ping-kinds.ts).
export const PING_KINDS = ["wave", "coffee", "mensa", "study"] as const;
export type PingKind = (typeof PING_KINDS)[number];

export function isPingKind(value: unknown): value is PingKind {
  return typeof value === "string" && (PING_KINDS as readonly string[]).includes(value);
}

const PING_TITLES: Record<MessageLanguage, Record<PingKind, (name: string) => string>> = {
  en: {
    wave: (name) => `👋 ${name} waves at you`,
    coffee: (name) => `☕ ${name}: Coffee?`,
    mensa: (name) => `🍽️ ${name}: Mensa?`,
    study: (name) => `📚 ${name}: Study together?`,
  },
  de: {
    wave: (name) => `👋 ${name} winkt dir zu`,
    coffee: (name) => `☕ ${name}: Kaffee?`,
    mensa: (name) => `🍽️ ${name}: Mensa?`,
    study: (name) => `📚 ${name}: Zusammen lernen?`,
  },
};

// "☕ Jonas: Coffee?" / "Jonas saw you're at uni." Nothing about where either of them is.
export function pingMessage(kind: PingKind, senderName: string, language: MessageLanguage = "en"): NotificationText {
  const body = language === "de" ? `${senderName} hat gesehen, dass du an der Uni bist.` : `${senderName} saw you're at uni.`;
  return { title: PING_TITLES[language][kind](senderName), body };
}

// A ping is about right now: after 30 minutes it's no use any more.
export function pingExpiry(now: Date): Date {
  return new Date(now.getTime() + 30 * MINUTE_MS);
}

// "Jonas wants to be friends on Campus Radar" / "Nothing is shared until you say yes." (#99). The
// second line answers the first worry ("can they see me now?"). The answer happens in the app,
// never on the notification, so no buttons.
export function friendRequestMessage(senderName: string, language: MessageLanguage = "en"): NotificationText {
  if (language === "de") {
    return {
      title: `${senderName} möchte auf Campus Radar mit dir befreundet sein`,
      body: "Es wird nichts geteilt, bis du Ja sagst.",
    };
  }
  return { title: `${senderName} wants to be friends on Campus Radar`, body: "Nothing is shared until you say yes." };
}

// A request waits 14 days for an answer (#96), so the notification is worth delivering until then.
export function friendRequestExpiry(now: Date): Date {
  return new Date(now.getTime() + 14 * 24 * 60 * MINUTE_MS);
}

// Settings → Notifications → "Send a test": says the same in the phone's language.
export function testMessage(language: MessageLanguage = "en"): NotificationText {
  return language === "de"
    ? { title: "Campus Radar", body: "Mitteilungen funktionieren. Hier hörst du von deinen Freunden." }
    : { title: "Campus Radar", body: "Notifications work. You'll hear from your friends here." };
}
