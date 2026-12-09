import type { InfoText } from "@/components/ui/InfoButton";

import { strings } from "@/lib/i18n/strings";

import { isEveryoneAvatar, type EveryoneAvatar } from "./avatars";
import { everyoneStrings } from "./strings";

// What `rpc("everyone_at_uni")` returns: one `{ avatar }` row per person at uni whom you don't
// know (supabase/migrations/…_everyone_on_campus.sql). Only the avatar, never a name or id.
// Anything else (a broken or unexpected answer) gives null, so the radar leaves strangers out
// instead of drawing something wrong.
export function parseStrangers(data: unknown): string[] | null {
  if (!Array.isArray(data)) {
    return null;
  }
  const avatars: string[] = [];
  for (const row of data) {
    const avatar: unknown = typeof row === "object" && row !== null ? (row as { avatar?: unknown }).avatar : undefined;
    // An avatar this version doesn't know yet (a newer list) still counts as a person.
    if (typeof avatar !== "string" || avatar.length === 0 || avatar.length > 16) {
      return null;
    }
    avatars.push(avatar);
  }
  return avatars;
}

// Your own avatar from `rpc("my_everyone_avatar")`, or null if it isn't one from the list.
export function parseMyAvatar(data: unknown): EveryoneAvatar | null {
  return isEveryoneAvatar(data) ? data : null;
}

// "🦊 🐼 🐸 and 28 others" in the "At uni now" list: the first few avatars, then how many more.
export function strangersPreview(avatars: string[], shown: number = 3): { avatars: string[]; more: number } {
  const first = avatars.slice(0, shown);
  return { avatars: first, more: avatars.length - first.length };
}

// The words next to them: everyone you don't know, in one line.
export function strangersLine(count: number): string {
  return strings(everyoneStrings).strangers(count);
}

// Behind the ⓘ next to "Show me in Everyone" in Settings → Privacy (#117: explanations go there).
export function everyoneInfo(): InfoText {
  const s = strings(everyoneStrings);
  return { title: s.everyoneInfoTitle, text: [s.everyoneInfo1, s.everyoneInfo2, s.everyoneInfo3] };
}

// Behind the ⓘ next to "Your avatar".
export function avatarInfo(): InfoText {
  const s = strings(everyoneStrings);
  return { title: s.yourAvatar, text: [s.avatarInfo1, s.avatarInfo2] };
}
