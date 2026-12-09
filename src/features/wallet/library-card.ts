import { barcodeShape, type BarcodeFormat } from "@/components/ui/barcode-pattern";
import { strings } from "@/lib/i18n/strings";

import { walletStrings } from "./strings";

// A typed-in number is drawn as Code 128: the one format practically every barcode scanner
// reads out of the box. The library's system only receives the number the scanner reads, not
// which kind of barcode it came from.
export const TYPED_FORMAT: BarcodeFormat = "code128";

export type CardInput = { ok: true; number: string; format: BarcodeFormat } | { ok: false; message: string };

// A number typed in by hand. Spaces are left out: cards often print the number in groups
// ("1234 5678"), but the barcode holds it without them. Letters become capitals, as printed on
// cards; a lowercase "x" typed on a phone keyboard would otherwise be a different number.
export function cardFromTyped(text: string): CardInput {
  const typed = text.replace(/\s+/g, "");
  if (typed.length === 0) {
    return { ok: false, message: strings(walletStrings).typeNumberError };
  }
  // Checked before capitalising: "ß" would turn into "SS".
  const number = /^[\x21-\x7E]+$/.test(typed) ? typed.toUpperCase() : "";
  if (number.length === 0 || number.length > 40 || barcodeShape(TYPED_FORMAT, number) === null) {
    return { ok: false, message: strings(walletStrings).onlyPrintedCharacters };
  }
  return { ok: true, number, format: TYPED_FORMAT };
}

// Cards saved with the camera scanner (removed in #124) may hold a wrong number: it saved the
// first thing it read, and a blurry frame can read as a different, still valid-looking number.
// They stay (nobody loses their card), but ask to be checked until their owner types the
// number in or says it matches the plastic card.
export function needsNumberCheck(card: { isTyped: boolean; isChecked?: boolean }): boolean {
  return !card.isTyped && card.isChecked !== true;
}
