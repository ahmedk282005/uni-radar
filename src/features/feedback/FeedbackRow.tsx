import { useState } from "react";

import { SettingsRow } from "@/components/ui/SettingsRow";
import { useStrings } from "@/lib/i18n/strings";

import { FeedbackSheet } from "./FeedbackSheet";
import { feedbackStrings } from "./strings";

// The permanent way to send feedback, also after the radar card was closed.
export function FeedbackRow() {
  const s = useStrings(feedbackStrings);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <SettingsRow title={s.sendFeedback} onPress={() => setIsOpen(true)} />
      {isOpen && <FeedbackSheet onClose={() => setIsOpen(false)} />}
    </>
  );
}
