// The avatars people outside your groups and friends see instead of your name in Everyone (#122).
// The same list, in the same order, is in the database
// (supabase/migrations/…_everyone_on_campus.sql, private.everyone_avatar_choices()), which hands
// out a random one at sign-up and refuses anything else; avatars.test.ts checks the two match.
// Animals only: no faces, flags or skin tones that could say something about a person, and
// nothing that reads as an insult when it's handed out at random.
export const EVERYONE_AVATARS = [
  "🦊", "🐼", "🐸", "🐙", "🦉", "🐢", "🦔", "🐝", "🦋", "🐧", "🐨", "🦁",
  "🐯", "🐰", "🐻", "🦄", "🐳", "🐬", "🦀", "🐞", "🦒", "🦘", "🦦", "🦩",
  "🦜", "🐘", "🦓", "🐹", "🐱", "🐶", "🦝", "🐠", "🐺", "🦈", "🐲", "🦚",
] as const;

export type EveryoneAvatar = (typeof EVERYONE_AVATARS)[number];

export function isEveryoneAvatar(value: unknown): value is EveryoneAvatar {
  return typeof value === "string" && (EVERYONE_AVATARS as readonly string[]).includes(value);
}
