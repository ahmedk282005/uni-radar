import makeQrCode from "qrcode-generator";

// One horizontal stretch of dark modules in a QR code row, in module units.
export type QrRun = { row: number; start: number; length: number };

export type QrShape = { size: number; runs: QrRun[] };

// Turns text into the dark parts of a QR code. Neighbouring dark modules in a row are merged
// into one run, so drawing a code takes a few hundred small Views instead of ~1,000.
// Error correction "M" (15 %): survives glare on a phone screen and keeps the code small.
export function qrShape(text: string): QrShape {
  const qr = makeQrCode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const size = qr.getModuleCount();
  const runs: QrRun[] = [];
  for (let row = 0; row < size; row++) {
    let start = -1;
    for (let col = 0; col <= size; col++) {
      const isDark = col < size && qr.isDark(row, col);
      if (isDark && start === -1) start = col;
      if (!isDark && start !== -1) {
        runs.push({ row, start, length: col - start });
        start = -1;
      }
    }
  }
  return { size, runs };
}
