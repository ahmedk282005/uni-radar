import { useCallback, useEffect, useRef, useState } from "react";

import { fetchMyAvatar } from "@/features/everyone/everyone-api";
import type { EveryoneAvatar } from "@/features/everyone/avatars";

import { fetchCountedOnCampus } from "./campus-api";
import { joinCampusFloats, type FloatsConnection } from "./floats-api";
import { addSeen, berlinDay, NO_TOTAL, shownTotal, withServerTotal, type TapTotal } from "./tap-counter";
import { addTaps, fetchTapTotal } from "./tap-counter-api";
import { FLOAT_MS, makeFloats, TapBatcher, type FloatItem, type FloatMessage } from "./floats";

// "I'm here" floats, rising next to the radar (#300: on the campus card at the bottom it was too
// hard to find). Everyone signed in sees other people's floats live; you can send your own only
// while you're at uni and in Everyone (the database checks the same thing; this decides whether
// the button is lit, and `blocked` says why not, so a tap can explain it).
//
// `atUni` comes from the radar (your own row). `refresh` is called with the radar's own loading,
// so turning "Show me in Everyone" off in Settings hides the button at the next reload.
export type FloatsBlocked = "not-at-uni" | "not-in-everyone";

export function useCampusFloats(
  userId: string | null,
  atUni: boolean,
): {
  floats: FloatItem[];
  canSend: boolean;
  // Why you can't send right now (null: you can, or it isn't known yet).
  blocked: FloatsBlocked | null;
  myAvatar: EveryoneAvatar | null;
  // How often everyone has tapped "I'm here" so far, climbing live (null: not known).
  tapTotal: number | null;
  tap: () => void;
  refresh: () => Promise<void>;
} {
  const [floats, setFloats] = useState<FloatItem[]>([]);
  const [myAvatar, setMyAvatar] = useState<EveryoneAvatar | null>(null);
  const [isInEveryone, setIsInEveryone] = useState(false);
  // Whether "Show me in Everyone" was read since you arrived; until then, no reason to give.
  const [isChecked, setIsChecked] = useState(false);
  const [tapTotal, setTapTotal] = useState<TapTotal>(NO_TOTAL);
  const canSend = userId !== null && atUni && isInEveryone && myAvatar !== null;
  const blocked: FloatsBlocked | null = !atUni ? "not-at-uni" : isChecked && !isInEveryone ? "not-in-everyone" : null;

  const nextKey = useRef(0);
  const onScreen = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const connection = useRef<FloatsConnection | null>(null);

  const show = useCallback((message: FloatMessage) => {
    const added = makeFloats(message, onScreen.current, nextKey.current);
    if (added.length === 0) {
      return;
    }
    nextKey.current += added.length;
    onScreen.current += added.length;
    setFloats((current) => [...current, ...added]);
    // Each float takes itself away once it has risen and faded.
    for (const float of added) {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        onScreen.current -= 1;
        setFloats((current) => current.filter((f) => f.key !== float.key));
      }, float.delayMs + FLOAT_MS + 100);
      timers.current.add(timer);
    }
  }, []);

  // Whether you could send: your avatar and "Show me in Everyone". Only needed while you're at uni;
  // a failure just keeps the button hidden.
  const loadSender = useCallback(async (): Promise<{ avatar: EveryoneAvatar; counted: boolean } | null> => {
    if (userId === null || !atUni) {
      return null;
    }
    try {
      const [avatar, counted] = await Promise.all([fetchMyAvatar(), fetchCountedOnCampus(userId)]);
      return { avatar, counted };
    } catch {
      return null;
    }
  }, [userId, atUni]);

  const apply = useCallback((sender: { avatar: EveryoneAvatar; counted: boolean } | null) => {
    if (sender === null) {
      setIsInEveryone(false);
      setIsChecked(false);
    } else {
      setMyAvatar(sender.avatar);
      setIsInEveryone(sender.counted);
      setIsChecked(true);
    }
  }, []);

  const loadTotal = useCallback(async () => {
    const server = await fetchTapTotal();
    if (server !== null) {
      setTapTotal((current) => withServerTotal(current, server));
    }
  }, []);

  const refresh = useCallback(async () => {
    const [sender] = await Promise.all([loadSender(), loadTotal()]);
    apply(sender);
  }, [apply, loadSender, loadTotal]);

  // The counter, once signed in (refreshed with the radar).
  useEffect(() => {
    if (userId === null) {
      return;
    }
    let isCurrent = true;
    fetchTapTotal().then((server) => {
      if (isCurrent && server !== null) {
        setTapTotal((current) => withServerTotal(current, server));
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  // A new day (Berlin midnight) starts the counter from 0: forget yesterday's number and ask the
  // server, which has started over too. Checked every 30 s, which also covers a phone that was
  // asleep overnight.
  useEffect(() => {
    if (userId === null) {
      return;
    }
    let day = berlinDay(new Date());
    const timer = setInterval(() => {
      const now = berlinDay(new Date());
      if (now !== day) {
        day = now;
        // Today starts at 0 (the meter stays visible, showing the first goal), then the server's answer.
        setTapTotal({ base: 0, seen: 0 });
        loadTotal();
      }
    }, 30_000);
    return () => clearInterval(timer);
  }, [userId, loadTotal]);

  // Again whenever you arrive at uni or leave.
  useEffect(() => {
    let isCurrent = true;
    loadSender().then((sender) => {
      if (isCurrent) {
        apply(sender);
      }
    });
    return () => {
      isCurrent = false;
    };
  }, [apply, loadSender]);

  // Joined while signed in. Joined again when you become able to send: the database decides on
  // sending at the moment a phone joins.
  useEffect(() => {
    if (userId === null) {
      return;
    }
    const joined = joinCampusFloats((message) => {
      setTapTotal((current) => addSeen(current, message.taps));
      show(message);
    });
    connection.current = joined;
    return () => {
      joined.close();
      if (connection.current === joined) {
        connection.current = null;
      }
    };
  }, [userId, canSend, show]);

  // Bundles fast taps into few messages (see TapBatcher), sending with the latest avatar.
  const avatarRef = useRef(myAvatar);
  useEffect(() => {
    avatarRef.current = myAvatar;
  }, [myAvatar]);
  const batcher = useRef<TapBatcher | null>(null);
  useEffect(() => {
    const own = new TapBatcher((taps) => {
      const avatar = avatarRef.current;
      if (avatar !== null) {
        connection.current?.send({ avatar, taps });
        // The counter is separate from the floats: a lost answer just means no correction yet.
        addTaps(taps).then((server) => {
          if (server !== null) {
            setTapTotal((current) => withServerTotal(current, server));
          }
        });
      }
    });
    batcher.current = own;
    const ownTimers = timers.current;
    return () => {
      own.stop();
      batcher.current = null;
      ownTimers.forEach(clearTimeout);
      ownTimers.clear();
    };
  }, []);

  const tap = useCallback(() => {
    if (!canSend || myAvatar === null) {
      return;
    }
    // Your own float shows at once, but only taps that will really be sent, so what you see is
    // what others see.
    if (batcher.current?.tap() === true) {
      show({ avatar: myAvatar, taps: 1 });
      setTapTotal((current) => addSeen(current, 1));
    }
  }, [canSend, myAvatar, show]);

  return { floats, canSend, blocked, myAvatar, tapTotal: shownTotal(tapTotal), tap, refresh };
}
