import { supabase } from "@/lib/supabase";

// Tells the person you just sent a friend request by push notification (#99): "Jonas wants to be
// friends on Campus Radar". Call it after a request comes back as waiting, without waiting for it
// (a missed notification is no reason to fail the request). The server decides whether it goes
// out (only right after sending, once per person in 14 days, only to phones with notifications on)
// and answers the same either way, so there's nothing to read from the reply.
export async function notifyFriendRequest(personId: string): Promise<void> {
  await supabase.functions.invoke("friend-request-notify", { method: "POST", body: { to: personId } });
}
