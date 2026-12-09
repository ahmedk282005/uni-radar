import { useRouter } from "expo-router";
import { useEffect } from "react";

import { useSession } from "@/features/auth/SessionProvider";
import { usePendingInvite } from "@/features/groups/PendingInviteProvider";

import { TOURS, tourToShow } from "./tours";
import { readSeenTour, rememberTourSeen, TOUR_PLATFORM } from "./whats-new-storage";

// A moment on the radar first, so the tour clearly opens on top of the app people know.
const OPEN_DELAY_MS = 700;

// Opens "What's new" once after an update (#87), when the main app (the tabs) appears.
export function useWhatsNewOnStart() {
  const router = useRouter();
  const { session } = useSession();
  const { pendingCode } = usePendingInvite();
  const createdAt = session?.user.created_at ?? null;

  useEffect(() => {
    // A "Join this group?" question from an invite link comes first; the tour waits for it.
    if (createdAt === null || pendingCode !== null) {
      return;
    }
    const seen = readSeenTour();
    const tour = tourToShow(TOURS, seen, createdAt, TOUR_PLATFORM);
    if (tour === null) {
      return;
    }
    const timer = setTimeout(() => {
      // Seen as soon as it opens: once means once, even if the app is closed halfway through.
      rememberTourSeen(tour.id);
      // The tour it had seen before, so cards that already came then are skipped.
      router.push(seen === null ? "/whats-new" : { pathname: "/whats-new", params: { seen } });
    }, OPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [createdAt, pendingCode, router]);
}
