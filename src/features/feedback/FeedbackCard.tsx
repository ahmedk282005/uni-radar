import "@/lib/install-local-storage";

import { useState } from "react";

import { InfoCard } from "@/components/ui/InfoCard";
import { useOneAtATime } from "@/components/ui/OneAtATime";

import { FeedbackSheet } from "./FeedbackSheet";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { feedbackStrings } from "./strings";

// "Close" hides the card on this device for good; Settings → Feedback stays.
const DISMISSED_KEY = "uni-radar.feedback-card-dismissed";

// On the radar during the beta: testers don't read the download page, so the invitation to
// give feedback lives where they look every day.
export function FeedbackCard() {
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");
  const [isOpen, setIsOpen] = useState(false);
  const s = useStrings(feedbackStrings);
  const common = useStrings(commonStrings);

  // The last of the radar's prompts: only when no other one is waiting (#300).
  const mayShow = useOneAtATime("feedback", !isDismissed);
  if (!mayShow) {
    return null;
  }
  return (
    <>
      <InfoCard
        title={s.inBeta}
        primary={{ label: s.sendFeedback, onPress: () => setIsOpen(true) }}
        secondary={{
          label: common.close,
          onPress: () => {
            localStorage.setItem(DISMISSED_KEY, "yes");
            setIsDismissed(true);
          },
        }}
      />
      {isOpen && <FeedbackSheet onClose={() => setIsOpen(false)} />}
    </>
  );
}
