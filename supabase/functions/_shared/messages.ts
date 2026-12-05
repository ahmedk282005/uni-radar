// What notifications say (#24–#26). Plain functions without imports, so the app's unit tests
// (Jest) check them too (messages.test.ts next to this file). Never put a location in a message.

// TUHH is in Hamburg: times in notifications are German time, whatever the server's clock says.
const TIME_ZONE = "Europe/Berlin";

const MINUTE_MS = 60 * 1000;

export type NotificationText = { title: string; body: string };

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
}): NotificationText {
  // Posted for "Now" (or a minute or two late): the time would only be confusing.
  const isNow = plan.startsAt.getTime() - plan.now.getTime() < 2 * MINUTE_MS;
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
export function arrivalMessage(name: string): NotificationText {
  return { title: `${name} is at uni`, body: `You asked to hear when ${name} arrives.` };
}

// "Lena is at uni" is news for a while, not hours later on a phone that was off.
export function arrivalExpiry(now: Date): Date {
  return new Date(now.getTime() + 30 * MINUTE_MS);
}
