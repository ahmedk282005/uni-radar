import {
  barcodeShape,
  formatFromScan,
  normalizeScannedText,
  type BarcodeFormat,
} from "@/components/ui/barcode-pattern";

// A typed-in number is drawn as Code 128: the one format practically every barcode scanner
// reads out of the box. The library's system only receives the number the scanner reads, not
// which kind of barcode it came from. A scanned card keeps its own format instead, so the
// desk sees exactly what the plastic card shows.
export const TYPED_FORMAT: BarcodeFormat = "code128";

export type CardInput = { ok: true; number: string; format: BarcodeFormat } | { ok: false; message: string };

// What the camera found, checked before saving: only barcodes we can draw again exactly.
export function cardFromScan(type: string, data: string): CardInput {
  const format = formatFromScan(type);
  if (format === null) {
    return {
      ok: false,
      message: "That's not the kind of barcode a library card has. Point the camera at the bars on your card.",
    };
  }
  const number = normalizeScannedText(format, data);
  if (barcodeShape(format, number) === null) {
    return { ok: false, message: "Uni Radar can't redraw this barcode. Try typing the number instead." };
  }
  return { ok: true, number, format };
}

// A number typed in by hand. Spaces are left out: cards often print the number in groups
// ("1234 5678"), but the barcode holds it without them. Letters become capitals, as printed on
// cards; a lowercase "x" typed on a phone keyboard would otherwise be a different number.
export function cardFromTyped(text: string): CardInput {
  const typed = text.replace(/\s+/g, "");
  if (typed.length === 0) {
    return { ok: false, message: "Type the number printed under the barcode." };
  }
  // Checked before capitalising: "ß" would turn into "SS".
  const number = /^[\x21-\x7E]+$/.test(typed) ? typed.toUpperCase() : "";
  if (number.length === 0 || number.length > 40 || barcodeShape(TYPED_FORMAT, number) === null) {
    return { ok: false, message: "Use only the letters and digits printed under the barcode." };
  }
  return { ok: true, number, format: TYPED_FORMAT };
}
