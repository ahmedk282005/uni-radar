import "@/lib/install-local-storage";

import { useState } from "react";

import { InfoCard } from "@/components/ui/InfoCard";

import { FeedbackSheet } from "./FeedbackSheet";

// "Close" hides the card on this device for good; Settings → Feedback stays.
const DISMISSED_KEY = "uni-radar.feedback-card-dismissed";

// On the radar during the beta: testers don't read the download page, so the invitation to
// give feedback lives where they look every day.
export function FeedbackCard() {
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");
  const [isOpen, setIsOpen] = useState(false);

  if (isDismissed) {
    return null;
  }
  return (
    <>
      <InfoCard
        title="Uni Radar is in beta"
        text="Any and all feedback or features you'd like are greatly appreciated."
        primary={{ label: "Send feedback", onPress: () => setIsOpen(true) }}
        secondary={{
          label: "Close",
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
