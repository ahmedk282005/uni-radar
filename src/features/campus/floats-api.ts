// The live channel for "I'm here" floats (Realtime Broadcast). Messages pass from phone to phone
// and are never stored. supabase/migrations/…_campus_floats.sql decides who may listen (anyone
// signed in) and who may send (people at uni in Everyone); Realtime asks it when a phone joins,
// so a phone that just arrived at uni joins again to be allowed to send.
import type { RealtimeChannel } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

import { FLOAT_EVENT, FLOATS_CHANNEL, parseFloatMessage, type FloatMessage } from "./floats";

export type FloatsConnection = {
  send: (message: FloatMessage) => void;
  close: () => void;
};

// The policies check the channel's name, so every join uses the same name, and supabase.channel()
// hands back an existing channel with that name (adding a listener to an already joined one
// throws, see presence/realtime.ts). So joins and leaves wait for each other: a new join only
// starts once the old channel is fully gone.
let queue: Promise<void> = Promise.resolve();

async function leave(channel: RealtimeChannel): Promise<void> {
  await supabase.removeChannel(channel).catch(() => "error");
  // If leaving timed out, the old channel would still be handed out: drop it for good.
  if (supabase.getChannels().includes(channel)) {
    channel.teardown();
  }
}

export function joinCampusFloats(onFloat: (message: FloatMessage) => void): FloatsConnection {
  let channel: RealtimeChannel | null = null;
  let isClosed = false;

  queue = queue.then(() => {
    if (isClosed) {
      return;
    }
    channel = supabase.channel(FLOATS_CHANNEL, {
      // Private: the database's policies decide who gets in. Your own floats don't come back to
      // you (`self: false`): the app draws them the moment you tap.
      config: { private: true, broadcast: { self: false, ack: false } },
    });
    channel
      .on("broadcast", { event: FLOAT_EVENT }, ({ payload }) => {
        const message = parseFloatMessage(payload);
        if (message !== null && !isClosed) {
          onFloat(message);
        }
      })
      .subscribe();
  });

  return {
    send: (message) => {
      // Fire and forget: a float that gets lost is no loss. Before the join is through, the tap
      // only shows on your own phone.
      channel?.send({ type: "broadcast", event: FLOAT_EVENT, payload: message }).catch(() => {});
    },
    close: () => {
      isClosed = true;
      queue = queue.then(() => (channel === null ? undefined : leave(channel)));
    },
  };
}
