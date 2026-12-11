import { inviteLink } from "@/features/groups/invite-link";
import type { Group } from "@/features/groups/types";
import { strings } from "@/lib/i18n/strings";
import { formatTime } from "@/lib/time";

import { planStrings } from "./strings";
import type { Plan } from "./types";

// Sharing a plan with people who aren't on the app yet (#225): the group's normal invite link,
// plus the plan's title and time. Nothing new is made public: any member can already share the
// invite code, and the sender chose to send the plan.
//
//   https://…/uni-radar/app/?join=K7QX3M#plan=Mensa&at=2026-12-09T11:30Z
//
// The plan sits after the # on purpose: browsers never send that part to a server, so GitHub
// (which hosts the page) and link previews only ever see the invite code. The page
// (site/app/index.html) reads it in the browser and passes it on to the app's own link.

// Same limit as the database (plans.title, 1 to 40 characters).
const MAX_TITLE_LENGTH = 40;

export type SharedPlan = {
  title: string;
  startsAt: Date;
};

export function planInviteLink(plan: SharedPlan, inviteCode: string): string {
  return `${inviteLink(inviteCode)}#plan=${encodeURIComponent(plan.title)}&at=${formatUtcMinute(plan.startsAt)}`;
}

// The message for WhatsApp & co., in the sender's language. The time is written out ("at
// 12:30") rather than "in 20 min", because the message may be read much later.
export function planInviteMessage(plan: Plan, group: Group): string {
  const s = strings(planStrings);
  return [
    s.shareLine1(plan.title, formatTime(plan.startsAt)),
    s.shareLine2(group.name, planInviteLink(plan, group.inviteCode)),
    s.shareLine3(group.inviteCode),
  ].join("\n");
}

// The plan from an opened link (https or uniradar://), or null if it has none or it looks wrong.
// Anyone can write such a link, so it's checked like the invite code: a sane title and a time.
export function planFromLink(url: string): SharedPlan | null {
  const title = /[#?&]plan=([^&#]*)/.exec(url);
  const at = /[#?&]at=((\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})Z)/.exec(url);
  if (title === null || at === null) {
    return null;
  }
  const cleanTitle = safeDecode(title[1])
    // No line breaks or other control characters in a one-line title.
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .trim();
  if (cleanTitle.length === 0 || cleanTitle.length > MAX_TITLE_LENGTH) {
    return null;
  }
  const [year, month, day, hours, minutes] = at.slice(2).map(Number);
  // Months are 0-based in JavaScript. Date.UTC quietly rolls "13:75" over into the next hour, so
  // a time that doesn't come back out the same was not a real time.
  const startsAt = new Date(Date.UTC(year, month - 1, day, hours, minutes));
  if (formatUtcMinute(startsAt) !== at[1]) {
    return null;
  }
  return { title: cleanTitle, startsAt };
}

// "2026-12-09T11:30Z": UTC, to the minute. Short, and readable in the link.
function formatUtcMinute(date: Date): string {
  return `${date.toISOString().slice(0, 16)}Z`;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}
