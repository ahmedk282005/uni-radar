// Draws the radar's sweep (assets/radar/sweep.png): white on transparent, which the app colours
// itself (Image tintColor), its leading edge pointing up at 12 o'clock and a smooth afterglow
// trailing behind it, like a real sonar screen. The owner found the first sweep, built from
// stacked see-through slices, "fake": phones blend each slice in 8-bit steps, so the fade came
// out short and banded. A picture fades smoothly everywhere and is one view to turn.
// Run after changing the numbers below, then commit assets/radar/:
//
//   node scripts/render-radar-sweep.mjs
//
// No extra dependency: it writes the PNG itself. JavaScript-side assets ship in an over-the-air
// update, like the campus map's pictures (render-campus-map.mjs).
import { Buffer } from "node:buffer";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// 768 px: the radar's 128 pt outer ring at 3x, so it stays sharp on every phone.
const SIZE = 768;
// Each pixel is the average of 4 × 4 samples: smooth edges without a drawing library.
const SAMPLES = 4;
// The afterglow: brightness right behind the edge, how fast it falls off, and where it ends (degrees).
const PEAK = 0.46;
const DECAY = 34;
const SPAN = 110;
// The leading edge: a thin bright line about 1.5 pt wide.
const LINE_WIDTH = 2.2 / SIZE;

// Brightness `behind` degrees behind the leading edge: fast fall-off first, then a long tail,
// exactly 0 at SPAN.
function afterglow(behind) {
  if (behind >= SPAN) {
    return 0;
  }
  const end = Math.exp(-SPAN / DECAY);
  return (PEAK * (Math.exp(-behind / DECAY) - end)) / (1 - end);
}

// How opaque the picture is at (x, y), both from -1 to 1 with up positive.
function opacity(x, y) {
  const r = Math.hypot(x, y);
  if (r > 1) {
    return 0;
  }
  // Clockwise from 12 o'clock; the sweep turns clockwise, so its afterglow is counter-clockwise.
  const angle = ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
  const behind = (360 - angle) % 360;
  // A beam: a little brighter towards the rim (the middle is under your own face anyway).
  const glow = afterglow(behind) * (0.45 + 0.55 * r);
  const line = y > 0 ? 0.95 * Math.exp(-((x / LINE_WIDTH) ** 2)) * (0.15 + 0.85 * r) : 0;
  return 1 - (1 - glow) * (1 - line);
}

const coverage = new Float64Array(SIZE * SIZE);
for (let row = 0; row < SIZE; row++) {
  for (let col = 0; col < SIZE; col++) {
    let sum = 0;
    for (let sy = 0; sy < SAMPLES; sy++) {
      for (let sx = 0; sx < SAMPLES; sx++) {
        const x = ((col + (sx + 0.5) / SAMPLES) / SIZE) * 2 - 1;
        const y = 1 - ((row + (sy + 0.5) / SAMPLES) / SIZE) * 2;
        sum += opacity(x, y);
      }
    }
    coverage[row * SIZE + col] = sum / (SAMPLES * SAMPLES);
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const byte of bytes) {
    c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

// A greyscale + alpha PNG: white everywhere, the sweep as its transparency.
function png(width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits per channel
  header[9] = 4; // greyscale + alpha
  const raw = Buffer.alloc(height * (1 + width * 2));
  for (let row = 0; row < height; row++) {
    const start = row * (1 + width * 2);
    raw[start] = 0; // no filter
    for (let px = 0; px < width; px++) {
      raw[start + 1 + px * 2] = 255;
      raw[start + 2 + px * 2] = Math.round(Math.min(1, coverage[row * width + px]) * 255);
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const out = join(root, "assets/radar");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "sweep.png"), png(SIZE, SIZE));
console.log(`sweep.png  ${SIZE}×${SIZE}`);
