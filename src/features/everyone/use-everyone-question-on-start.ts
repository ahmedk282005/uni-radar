import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef } from "react";

import { useSession } from "@/features/auth/SessionProvider";
import { fetchCountedOnCampus } from "@/features/campus/campus-api";
import { usePendingInvite } from "@/features/groups/PendingInviteProvider";
import { TOURS, tourToShow } from "@/features/whats-new/tours";
import { readSeenTour, TOUR_PLATFORM } from "@/features/whats-new/whats-new-storage";

import { shouldAskEveryoneQuestion } from "./everyone-question";
import { readAnsweredEveryoneQuestion, rememberEveryoneQuestionAnswered } from "./everyone-question-storage";

// Like the "What's new" tour: a moment on the radar first.
const OPEN_DELAY_MS = 700;

// Asks "Show you in Everyone?" once (#159, owner's pick on Dec 9): GDPR's privacy-by-default rule
// expects people to choose before strangers can see them. Waits for a "Join this group?" question
// and for the "What's new" tour, and opens only on the radar, so it never stacks on another screen.
export function useEveryoneQuestionOnStart() {
  const router = useRouter();
  const pathname = usePathname();
  const { session } = useSession();
  const { pendingCode } = usePendingInvite();
  const userId = session?.user.id ?? null;
  const createdAt = session?.user.created_at ?? null;
  // Once per app start at most, even if the person leaves the question without answering.
  const hasOpened = useRef(false);

  useEffect(() => {
    if (userId === null || createdAt === null || pendingCode !== null || pathname !== "/" || hasOpened.current) {
      return;
    }
    const answered = readAnsweredEveryoneQuestion();
    if (answered.includes(userId)) {
      return;
    }
    // The tour opens first; it counts as seen as soon as it opens, so back on the radar this passes.
    if (tourToShow(TOURS, readSeenTour(), createdAt, TOUR_PLATFORM) !== null) {
      return;
    }
    let isCancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    fetchCountedOnCampus(userId)
      .then((isInEveryone) => {
        if (isCancelled) {
          return;
        }
        if (!shouldAskEveryoneQuestion({ answered, userId, isInEveryone })) {
          // Already off: that was their own choice.
          rememberEveryoneQuestionAnswered(userId);
          return;
        }
        timer = setTimeout(() => {
          hasOpened.current = true;
          router.push("/everyone-question");
        }, OPEN_DELAY_MS);
      })
      // Offline: ask on a later start.
      .catch(() => undefined);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [userId, createdAt, pendingCode, pathname, router]);
}
