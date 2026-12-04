import { supabase } from "@/lib/supabase";

// supabase.channel() hands back an existing channel with the same name, and removing a channel
// finishes later. A screen that unmounts and mounts again quickly would then get the old,
// already subscribed channel, and adding a listener to it throws. So every subscription gets
// its own name.
let subscriptionCount = 0;

// Calls `onChange` whenever something on the radar changes — a presence row (status or note),
// a plan or an answer — and returns a function that stops listening. Supabase checks every
// change against the subscriber's RLS policies, so only changes from the user's groups arrive.
//
// No DELETE events anywhere: Postgres can't apply RLS to them, so they would reach every
// subscriber. Status changes are UPDATEs of the one presence row; a deleted plan disappears at
// the next reload (and the app hides expired plans by their time anyway).
export function subscribeToPresenceChanges(onChange: () => void): () => void {
  const channel = supabase
    .channel(`presence-changes-${++subscriptionCount}`)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "presence" }, () => onChange())
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "plans" }, () => onChange())
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "plan_answers" }, () => onChange())
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "plan_answers" }, () => onChange())
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
