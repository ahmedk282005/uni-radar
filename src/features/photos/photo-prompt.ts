import "@/lib/install-local-storage";

// The one-time suggestion on the radar to add a photo (#321; owner, Dec 11: photos are optional,
// the app suggests one once). Remembered per account on this phone, so a second account on the
// same phone gets its own suggestion.

const SEEN_KEY = "uni-radar.photo-prompt-seen";

type PromptInput = {
  // Whether the server has answered, so "no photo" is known (not just not loaded yet).
  isLoaded: boolean;
  hasPhoto: boolean;
  // Someone who would see the photo: a friend or someone in one of your groups.
  hasPeople: boolean;
  alreadySeen: boolean;
};

// Only when a photo would make a difference: nobody sees it without friends or groups, so the
// suggestion waits until there's someone.
export function shouldShowPhotoPrompt({ isLoaded, hasPhoto, hasPeople, alreadySeen }: PromptInput): boolean {
  return isLoaded && !hasPhoto && hasPeople && !alreadySeen;
}

function seenBy(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function hasSeenPhotoPrompt(userId: string): boolean {
  return seenBy().includes(userId);
}

// After "Add photo" or "Not now": never again for this account on this phone.
export function markPhotoPromptSeen(userId: string): void {
  const ids = seenBy();
  if (!ids.includes(userId)) {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...ids, userId]));
  }
}
