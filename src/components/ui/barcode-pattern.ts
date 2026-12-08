// Turns a text into the bars of a one-dimensional barcode, for showing a library card on screen
// (src/features/wallet). Written here instead of using a barcode library: each format is a short
// table, and a library would be one more dependency for a few lines (like qr-matrix.ts).
//
// Only the formats that plastic cards use. The app redraws a card in the format its camera
// found, so a scanner at the desk sees the same kind of barcode as on the plastic card.

export type BarcodeFormat = "code128" | "code39" | "codabar" | "itf" | "ean13" | "ean8";

// A drawn barcode: where each dark bar starts and how wide it is, in modules (the narrowest
// bar or gap). Without the quiet zone: the white margin is added when drawing.
export type BarcodeShape = {
  bars: { start: number; width: number }[];
  length: number;
  // White margin each side needs, in modules: scanners look for it to find where the code begins.
  quietZone: number;
};

// The names people see, e.g. "Saved as Code 39".
export const FORMAT_LABELS: Record<BarcodeFormat, string> = {
  code128: "Code 128",
  code39: "Code 39",
  codabar: "Codabar",
  itf: "ITF",
  ean13: "EAN-13",
  ean8: "EAN-8",
};

// The camera reports the format with expo-camera's names, which differ a little between Android
// (ML Kit) and iPhones (AVFoundation). null = a format we can't redraw (QR codes and the like).
export function formatFromScan(type: string): BarcodeFormat | null {
  switch (type.toLowerCase()) {
    case "code128":
    case "org.iso.code128":
      return "code128";
    case "code39":
    case "code39mod43":
    case "org.iso.code39":
    case "org.iso.code39mod43":
      return "code39";
    case "codabar":
      return "codabar";
    case "itf14":
    case "interleaved2of5":
    case "org.ansi.interleaved2of5":
    case "org.gs1.itf14":
      return "itf";
    case "ean13":
    case "upc_a":
    case "org.gs1.ean-13":
      return "ean13";
    case "ean8":
    case "org.gs1.ean-8":
      return "ean8";
    default:
      return null;
  }
}

// The bars for `text` in `format`, or null when the format can't hold that text (e.g. letters
// in an EAN code).
export function barcodeShape(format: BarcodeFormat, text: string): BarcodeShape | null {
  if (text.length === 0) {
    return null;
  }
  switch (format) {
    case "code128":
      return fromWidths(code128Widths(text), 10);
    case "code39":
      return fromWidths(code39Widths(text), 10);
    case "codabar":
      return fromWidths(codabarWidths(text), 10);
    case "itf":
      return fromWidths(itfWidths(text), 10);
    case "ean13":
      return fromModules(ean13Modules(text), 11);
    case "ean8":
      return fromModules(ean8Modules(text), 7);
  }
}

// What the camera gave us for an EAN-13 can also be a UPC-A code (12 digits): the same bars
// with a 0 in front.
export function normalizeScannedText(format: BarcodeFormat, text: string): string {
  const trimmed = text.trim();
  if (format === "ean13" && /^\d{12}$/.test(trimmed)) {
    return `0${trimmed}`;
  }
  return trimmed;
}

// Widths alternate bar, gap, bar, … starting with a bar.
function fromWidths(widths: number[] | null, quietZone: number): BarcodeShape | null {
  if (widths === null) {
    return null;
  }
  const bars: BarcodeShape["bars"] = [];
  let position = 0;
  widths.forEach((width, index) => {
    if (index % 2 === 0) {
      bars.push({ start: position, width });
    }
    position += width;
  });
  return { bars, length: position, quietZone };
}

// "1" = dark module, "0" = light module.
function fromModules(modules: string | null, quietZone: number): BarcodeShape | null {
  if (modules === null) {
    return null;
  }
  const bars: BarcodeShape["bars"] = [];
  for (const match of modules.matchAll(/1+/g)) {
    bars.push({ start: match.index, width: match[0].length });
  }
  return { bars, length: modules.length, quietZone };
}

// Wide elements are 3 modules, narrow ones 1: the ratio the standards prefer, and a whole
// number so every bar lands on whole screen pixels.
const WIDE = 3;

function wideNarrow(pattern: string): number[] {
  return [...pattern].map((element) => (element === "1" ? WIDE : 1));
}

// ---- Code 128 ----

// Every symbol's bar/gap widths (values 0–105), from the standard (ISO/IEC 15417).
const CODE128_PATTERNS = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
  "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
  "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
  "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
  "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
  "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
  "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
  "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
  "114131", "311141", "411131", "211412", "211214", "211232",
];
const CODE128_STOP = "2331112";
const START_B = 104;
const START_C = 105;
const SWITCH_TO_B = 100;
const SWITCH_TO_C = 99;

// Code set B holds printable ASCII; set C packs two digits into one symbol, so long numbers
// (the usual library card) come out about half as wide. Runs of 4+ digits use set C; an odd
// run starts with one digit in set B so the rest pairs up.
function code128Values(text: string): number[] | null {
  if (!/^[\x20-\x7E]+$/.test(text)) {
    return null;
  }
  const values: number[] = [];
  let set: "B" | "C" | null = null;
  function switchTo(next: "B" | "C") {
    if (set !== next) {
      values.push(set === null ? (next === "B" ? START_B : START_C) : next === "B" ? SWITCH_TO_B : SWITCH_TO_C);
      set = next;
    }
  }
  let i = 0;
  while (i < text.length) {
    let digitRun = /^\d*/.exec(text.slice(i))?.[0].length ?? 0;
    if (digitRun < 4) {
      switchTo("B");
      values.push(text.charCodeAt(i) - 32);
      i += 1;
      continue;
    }
    if (digitRun % 2 === 1) {
      switchTo("B");
      values.push(text.charCodeAt(i) - 32);
      i += 1;
      digitRun -= 1;
    }
    switchTo("C");
    for (const end = i + digitRun; i < end; i += 2) {
      values.push(Number(text.slice(i, i + 2)));
    }
  }
  return values;
}

function code128Widths(text: string): number[] | null {
  const values = code128Values(text);
  if (values === null) {
    return null;
  }
  // Check symbol: the start value plus each later value times its position, mod 103.
  const checksum = values.reduce((sum, value, index) => sum + value * Math.max(index, 1), 0) % 103;
  const patterns = [...values, checksum].map((value) => CODE128_PATTERNS[value]).join("") + CODE128_STOP;
  return [...patterns].map(Number);
}

// ---- Code 39 ----

// Nine elements per character (bar, gap, bar, …), "1" = wide; exactly three are wide.
const CODE39_PATTERNS: Record<string, string> = {
  "0": "000110100", "1": "100100001", "2": "001100001", "3": "101100000", "4": "000110001",
  "5": "100110000", "6": "001110000", "7": "000100101", "8": "100100100", "9": "001100100",
  A: "100001001", B: "001001001", C: "101001000", D: "000011001", E: "100011000",
  F: "001011000", G: "000001101", H: "100001100", I: "001001100", J: "000011100",
  K: "100000011", L: "001000011", M: "101000010", N: "000010011", O: "100010010",
  P: "001010010", Q: "000000111", R: "100000110", S: "001000110", T: "000010110",
  U: "110000001", V: "011000001", W: "111000000", X: "010010001", Y: "110010000",
  Z: "011010000", "-": "010000101", ".": "110000100", " ": "011000100", $: "010101000",
  "/": "010100010", "+": "010001010", "%": "000101010", "*": "010010100",
};

function code39Widths(text: string): number[] | null {
  if (text.includes("*") || [...text].some((char) => CODE39_PATTERNS[char] === undefined)) {
    return null;
  }
  const widths: number[] = [];
  [...`*${text}*`].forEach((char, index) => {
    if (index > 0) {
      // A narrow gap between characters.
      widths.push(1);
    }
    widths.push(...wideNarrow(CODE39_PATTERNS[char]));
  });
  return widths;
}

// ---- Codabar ----

// Seven elements per character (bar, gap, …), "1" = wide.
const CODABAR_PATTERNS: Record<string, string> = {
  "0": "0000011", "1": "0000110", "2": "0001001", "3": "1100000", "4": "0010010",
  "5": "1000010", "6": "0100001", "7": "0100100", "8": "0110000", "9": "1001000",
  "-": "0001100", $: "0011000", ":": "1000101", "/": "1010001", ".": "1010100",
  "+": "0010101", A: "0011010", B: "0101001", C: "0001011", D: "0001110",
};

// Codabar starts and ends with one of A–D. Scanners usually leave them out of what they report,
// so a scan without them gets "A" at both ends.
function codabarWidths(text: string): number[] | null {
  const upper = text.toUpperCase();
  const hasGuards = /^[A-D].*[A-D]$/.test(upper) && upper.length >= 2;
  const full = hasGuards ? upper : `A${upper}A`;
  const body = full.slice(1, -1);
  if (!/^[0-9\-$:/.+]*$/.test(body)) {
    return null;
  }
  const widths: number[] = [];
  [...full].forEach((char, index) => {
    if (index > 0) {
      widths.push(1);
    }
    widths.push(...wideNarrow(CODABAR_PATTERNS[char]));
  });
  return widths;
}

// ---- ITF (Interleaved 2 of 5) ----

// Five elements per digit, "1" = wide. Digits come in pairs: the first one's pattern sets the
// bars, the second one's the gaps between them.
const ITF_PATTERNS = ["00110", "10001", "01001", "11000", "00101", "10100", "01100", "00011", "10010", "01010"];

function itfWidths(text: string): number[] | null {
  if (!/^\d+$/.test(text) || text.length % 2 === 1) {
    return null;
  }
  const widths = [1, 1, 1, 1];
  for (let i = 0; i < text.length; i += 2) {
    const bars = ITF_PATTERNS[Number(text[i])];
    const gaps = ITF_PATTERNS[Number(text[i + 1])];
    for (let k = 0; k < 5; k += 1) {
      widths.push(bars[k] === "1" ? WIDE : 1, gaps[k] === "1" ? WIDE : 1);
    }
  }
  widths.push(WIDE, 1, 1);
  return widths;
}

// ---- EAN-13 / EAN-8 ----

const EAN_L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
// R codes are L codes inverted; G codes are R codes backwards.
const EAN_R = EAN_L.map((code) => [...code].map((bit) => (bit === "1" ? "0" : "1")).join(""));
const EAN_G = EAN_R.map((code) => [...code].reverse().join(""));
// EAN-13's first digit isn't drawn: it decides which of the next six digits use G codes.
const EAN13_PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

function eanCheckDigitIsValid(digits: string): boolean {
  const body = [...digits.slice(0, -1)].map(Number);
  // Weights 3 and 1 alternate, counted from the digit next to the check digit.
  const sum = body.reverse().reduce((total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(digits.at(-1));
}

function ean13Modules(text: string): string | null {
  if (!/^\d{13}$/.test(text) || !eanCheckDigitIsValid(text)) {
    return null;
  }
  const parity = EAN13_PARITY[Number(text[0])];
  let modules = "101";
  for (let i = 1; i <= 6; i += 1) {
    const digit = Number(text[i]);
    modules += parity[i - 1] === "L" ? EAN_L[digit] : EAN_G[digit];
  }
  modules += "01010";
  for (let i = 7; i <= 12; i += 1) {
    modules += EAN_R[Number(text[i])];
  }
  return `${modules}101`;
}

function ean8Modules(text: string): string | null {
  if (!/^\d{8}$/.test(text) || !eanCheckDigitIsValid(text)) {
    return null;
  }
  let modules = "101";
  for (let i = 0; i < 4; i += 1) {
    modules += EAN_L[Number(text[i])];
  }
  modules += "01010";
  for (let i = 4; i < 8; i += 1) {
    modules += EAN_R[Number(text[i])];
  }
  return `${modules}101`;
}
