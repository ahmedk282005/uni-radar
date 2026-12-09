// The one-time "Show you in Everyone?" question (#159): who on this phone has answered it.
// Pure helpers, so the rules are unit-tested; the storage itself is in everyone-question-storage.ts.

// The stored value: a JSON list of the user ids that answered on this phone. Anything unreadable
// counts as "nobody answered yet": asking once more is better than never asking.
export function parseAnswered(raw: string | null): string[] {
  if (raw === null) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function withAnswered(answered: readonly string[], userId: string): string[] {
  return answered.includes(userId) ? [...answered] : [...answered, userId];
}

type AskInput = {
  answered: readonly string[];
  userId: string;
  // The "Show me in Everyone" switch as the server has it.
  isInEveryone: boolean;
};

// Ask only people who are in Everyone without having chosen it: the switch is on by default. Someone
// who already turned it off has made their choice, so the question would only nag.
export function shouldAskEveryoneQuestion({ answered, userId, isInEveryone }: AskInput): boolean {
  return isInEveryone && !answered.includes(userId);
}
