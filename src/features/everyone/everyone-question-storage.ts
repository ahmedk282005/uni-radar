import "@/lib/install-local-storage";

import { parseAnswered, withAnswered } from "./everyone-question";

// Kept after signing out, like the intro and the tips. Per account, so a second account on the
// same phone is still asked. A new phone or a reinstall asks again (only if the switch is still on).
const ANSWERED_KEY = "uni-radar.everyone-question-answered";

export function readAnsweredEveryoneQuestion(): string[] {
  return parseAnswered(localStorage.getItem(ANSWERED_KEY));
}

export function rememberEveryoneQuestionAnswered(userId: string): void {
  localStorage.setItem(ANSWERED_KEY, JSON.stringify(withAnswered(readAnsweredEveryoneQuestion(), userId)));
}
