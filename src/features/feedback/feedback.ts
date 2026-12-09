import { strings } from "@/lib/i18n/strings";

import { feedbackStrings } from "./strings";

// Same limit as the database (public.feedback.message).
export const MAX_FEEDBACK_LENGTH = 2000;

// null when the message can be sent, otherwise what to tell the person.
export function validateFeedback(message: string): string | null {
  const trimmed = message.trim();
  if (trimmed === "") {
    return strings(feedbackStrings).writeSomething;
  }
  if (trimmed.length > MAX_FEEDBACK_LENGTH) {
    return `That's a bit long: at most ${MAX_FEEDBACK_LENGTH} characters.`;
  }
  return null;
}
