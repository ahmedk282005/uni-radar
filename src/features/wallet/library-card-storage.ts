import "@/lib/install-local-storage";

import type { BarcodeFormat } from "@/components/ui/barcode-pattern";

// The library card lives on this phone only (owner's choice): never sent to our server, so a
// new phone means scanning it again. It remembers whose it is, so another account signed in on
// the same phone never sees it; signing back in brings it back. Deleting the account removes it.
const CARD_KEY = "uni-radar.wallet.library-card";

export type LibraryCard = {
  userId: string;
  // Exactly what the barcode holds (and what the desk scanner reads).
  number: string;
  format: BarcodeFormat;
  // Typed in rather than scanned: the format is our pick, not the plastic card's.
  isTyped: boolean;
  addedAt: string;
};

export function loadLibraryCard(userId: string): LibraryCard | null {
  const stored = localStorage.getItem(CARD_KEY);
  if (stored === null) {
    return null;
  }
  try {
    const card = JSON.parse(stored) as LibraryCard;
    return card.userId === userId ? card : null;
  } catch {
    return null;
  }
}

export function saveLibraryCard(card: LibraryCard): void {
  localStorage.setItem(CARD_KEY, JSON.stringify(card));
}

export function removeLibraryCard(): void {
  localStorage.removeItem(CARD_KEY);
}
