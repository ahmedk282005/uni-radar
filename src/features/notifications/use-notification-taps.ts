// Opens the screen a notification is about when someone taps it (#99): a friend request opens
// the Groups tab, where it waits at the top with Accept / Not now. Used by the tabs layout, so it
// only runs once someone is signed in and the tabs exist: a tap that started the app is picked up
// when the tabs appear (the router can't open the Groups tab while a spinner or the sign-in
// screen is showing).
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";

import { rememberCampusPart } from "@/features/events/campus-part";

import { notificationTap } from "./notification-actions";

// A tap that started the app arrives twice: as the app's "last response" and through the
// listener. Kept for as long as the app runs, so each tap opens the screen once.
let handledTapId: string | null = null;

export function useNotificationTaps(): void {
  const router = useRouter();

  useEffect(() => {
    function open(response: Notifications.NotificationResponse | null): void {
      const tap = notificationTap(response);
      if (tap === null || tap.notificationId === handledTapId) {
        return;
      }
      handledTapId = tap.notificationId;
      // Forgotten once handled, so signing out and in again, or the restart after an update,
      // doesn't open it a second time.
      try {
        Notifications.clearLastNotificationResponse();
      } catch {
        // Not available: handledTapId still covers this run of the app.
      }
      // dismissTo rather than navigate: from a screen on top of the tabs (a group page),
      // navigate would push a second copy of the tabs. dismissTo goes back to them and switches
      // to Groups.
      // The Campus tab reads its part when it comes into view, so this goes first.
      if (tap.campusPart !== undefined) {
        rememberCampusPart(tap.campusPart);
      }
      router.dismissTo(tap.href);
    }

    try {
      open(Notifications.getLastNotificationResponse());
    } catch {
      // No last response to read: taps while the app runs still arrive below.
    }
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [router]);
}
