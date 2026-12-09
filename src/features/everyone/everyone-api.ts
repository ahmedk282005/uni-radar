// Everyone on campus (#122): who is at uni as avatars, and your own avatar.
// supabase/migrations/…_everyone_on_campus.sql decides who is included and hands out only avatars.
import { supabase } from "@/lib/supabase";

import type { EveryoneAvatar } from "./avatars";
import { parseMyAvatar, parseStrangers } from "./everyone";
import { strings } from "@/lib/i18n/strings";
import { everyoneStrings } from "./strings";

// The avatars of everyone at uni whom you don't know (your groups and friends come with the radar's
// own query, by name). Sorted by avatar, never by arrival.
export async function fetchStrangersAtUni(): Promise<string[]> {
  const { data, error } = await supabase.rpc("everyone_at_uni");
  const avatars = error ? null : parseStrangers(data);
  if (avatars === null) {
    throw new Error(strings(everyoneStrings).loadEveryoneError);
  }
  return avatars;
}

export async function fetchMyAvatar(): Promise<EveryoneAvatar> {
  const { data, error } = await supabase.rpc("my_everyone_avatar");
  const avatar = error ? null : parseMyAvatar(data);
  if (avatar === null) {
    throw new Error(strings(everyoneStrings).loadAvatarError);
  }
  return avatar;
}

export async function setMyAvatar(avatar: EveryoneAvatar): Promise<EveryoneAvatar> {
  const { data, error } = await supabase.rpc("set_my_everyone_avatar", { new_avatar: avatar });
  const saved = error ? null : parseMyAvatar(data);
  if (saved === null) {
    throw new Error(strings(everyoneStrings).saveError);
  }
  return saved;
}
