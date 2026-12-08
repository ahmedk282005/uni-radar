import { barcodeShape, formatFromScan, normalizeScannedText, type BarcodeFormat } from "./barcode-pattern";

// The bars as "1" (dark) and "0" (light) modules.
function modules(format: BarcodeFormat, text: string): string {
  const shape = barcodeShape(format, text);
  if (shape === null) {
    throw new Error(`can't encode ${text} as ${format}`);
  }
  const cells = new Array<string>(shape.length).fill("0");
  for (const bar of shape.bars) {
    cells.fill("1", bar.start, bar.start + bar.width);
  }
  return cells.join("");
}

// Narrow/wide elements only: barcode writers differ in how wide "wide" is (2 or 3 modules).
function elements(moduleString: string): string {
  const trimmed = moduleString.replace(/^0+|0+$/g, "");
  return (trimmed.match(/1+|0+/g) ?? []).map((run) => (run.length > 1 ? "w" : "n")).join("");
}

// The expected bars below were made by a separate implementation (zxing-cpp's barcode writer),
// and every format was also read back with zxing-cpp's reader while building this.
describe("barcodeShape", () => {
  it("draws EAN-13 and EAN-8 exactly like the standard", () => {
    expect(modules("ean13", "4006381333931")).toBe(
      "10100011010100111010111101111010001001011001101010100001010000101000010111010010000101100110101",
    );
    expect(modules("ean8", "96385074")).toBe("1010001011010111101111010110111010101001110111001010001001011100101");
  });

  it("draws ITF with start and stop bars", () => {
    expect(modules("itf", "12345678901231")).toBe(
      "101011101000101011100011101110100010100011101000111000101010001010111000111010111010001110001011101000101011100011100011101010100011101",
    );
  });

  it("packs a long number into Code 128 set C", () => {
    expect(modules("code128", "1234567890")).toBe(
      "110100111001011001110010001011000111000101101100001010011011110110100111100101100011101011",
    );
  });

  it("draws Code 39 and Codabar with the right wide and narrow elements", () => {
    expect(elements(modules("code39", "TUB12345X"))).toBe(
      elements(
        "1001011011010101011011001011001010101101011010010110110100101011010110010101101101100101010101001101011011010011010101001011010110100101101101",
      ),
    );
    expect(elements(modules("codabar", "A40156B"))).toBe(
      elements("101100100101011010010101010011010101100101101010010100101011010010010110"),
    );
  });

  it("uses whole modules, 3 for every wide element", () => {
    const shape = barcodeShape("code39", "123");
    expect(shape?.bars.every((bar) => bar.width === 1 || bar.width === 3)).toBe(true);
  });

  it("gives Codabar start and stop letters when the scan left them out", () => {
    expect(modules("codabar", "40156")).toBe(modules("codabar", "A40156A"));
  });

  it("switches Code 128 between letters and digit runs, any odd length", () => {
    for (const text of ["A1234567B", "ab12cd123456ef1234567", "x", "12", "123456789"]) {
      const shape = barcodeShape("code128", text);
      expect(shape).not.toBeNull();
      // Every Code 128 symbol is 11 modules; the stop symbol 13.
      expect(((shape?.length ?? 0) - 13) % 11).toBe(0);
    }
  });

  it("refuses text the format can't hold", () => {
    expect(barcodeShape("ean13", "4006381333932")).toBeNull(); // wrong check digit
    expect(barcodeShape("ean8", "1234")).toBeNull();
    expect(barcodeShape("itf", "123")).toBeNull(); // ITF needs pairs of digits
    expect(barcodeShape("code39", "lowercase")).toBeNull();
    expect(barcodeShape("codabar", "A12X4B")).toBeNull();
    expect(barcodeShape("code128", "ümlaut")).toBeNull();
    expect(barcodeShape("code128", "")).toBeNull();
  });
});

describe("formatFromScan", () => {
  it("understands the names Android and iPhones report", () => {
    expect(formatFromScan("code39")).toBe("code39");
    expect(formatFromScan("org.iso.Code39Mod43")).toBe("code39");
    expect(formatFromScan("itf14")).toBe("itf");
    expect(formatFromScan("interleaved2of5")).toBe("itf");
    expect(formatFromScan("upc_a")).toBe("ean13");
    expect(formatFromScan("codabar")).toBe("codabar");
  });

  it("has no format for 2D codes", () => {
    expect(formatFromScan("qr")).toBeNull();
    expect(formatFromScan("pdf417")).toBeNull();
  });
});

describe("normalizeScannedText", () => {
  it("turns a 12-digit UPC-A into the EAN-13 it is drawn as", () => {
    expect(normalizeScannedText("ean13", "036000291452")).toBe("0036000291452");
    expect(barcodeShape("ean13", normalizeScannedText("ean13", "036000291452"))).not.toBeNull();
  });

  it("trims stray spaces", () => {
    expect(normalizeScannedText("code39", " 12345 ")).toBe("12345");
  });
});
