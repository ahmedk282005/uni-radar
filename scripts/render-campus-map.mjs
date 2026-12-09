// Draws the campus map's building pictures (#125) from the outlines in
// src/constants/campus-buildings.ts: one PNG per building, white on transparent, which the app
// colours itself (Image tintColor), so light and dark mode need no pictures of their own.
// Run after changing an outline, then commit assets/campus-map/:
//
//   node --experimental-strip-types scripts/render-campus-map.mjs
//
// No extra dependency: Node reads the TypeScript files directly (type stripping, on by default
// from Node 23.6) and writes the PNGs itself. The pictures are JavaScript-side assets, so they
// ship in an over-the-air update. src/features/campus-map/map-pictures.test.ts checks that
// they still match the outlines.
import { Buffer } from "node:buffer";
import { mkdirSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

// The app's imports leave out ".ts" (Metro and Jest add it); Node needs it, so add it here.
register(
  "data:text/javascript," +
    encodeURIComponent(`
      export async function resolve(specifier, context, next) {
        try {
          return await next(specifier, context);
        } catch (error) {
          if (specifier.startsWith(".") && !specifier.endsWith(".ts")) {
            return next(specifier + ".ts", context);
          }
          throw error;
        }
      }`),
);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { CAMPUS_BUILDINGS, UNNAMED_ANNEX } = await import(join(root, "src/constants/campus-buildings.ts"));
const { PIXELS_PER_METRE, pictureBox, pictureName, toMapOutline } = await import(
  join(root, "src/features/campus-map/map-geometry.ts")
);

// Coverage of each pixel by the outline, 0–1, with 4 sub-rows per pixel and exact coverage
// along each row, so edges come out smooth.
function rasterize(outline) {
  const box = pictureBox(outline);
  const width = Math.round(box.width * PIXELS_PER_METRE);
  const height = Math.round(box.height * PIXELS_PER_METRE);
  const points = toMapOutline(outline).map((p) => ({
    x: (p.x - box.x) * PIXELS_PER_METRE,
    y: (p.y - box.y) * PIXELS_PER_METRE,
  }));
  const coverage = new Float32Array(width * height);
  const SUB = 4;
  for (let row = 0; row < height; row++) {
    for (let sub = 0; sub < SUB; sub++) {
      const y = row + (sub + 0.5) / SUB;
      const crossings = [];
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const a = points[i];
        const b = points[j];
        if (a.y > y !== b.y > y) {
          crossings.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
        }
      }
      crossings.sort((p, q) => p - q);
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        const from = Math.max(0, crossings[k]);
        const to = Math.min(width, crossings[k + 1]);
        for (let px = Math.floor(from); px < Math.ceil(to); px++) {
          const overlap = Math.min(to, px + 1) - Math.max(from, px);
          if (overlap > 0) {
            coverage[row * width + px] += overlap / SUB;
          }
        }
      }
    }
  }
  return { width, height, coverage };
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

// A greyscale + alpha PNG: white everywhere, the building's coverage as its transparency.
function png({ width, height, coverage }) {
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

const out = join(root, "assets/campus-map");
mkdirSync(out, { recursive: true });
const shapes = [...CAMPUS_BUILDINGS.map((b) => [b.id, b.outline]), ["annex", UNNAMED_ANNEX]];
for (const [id, outline] of shapes) {
  const picture = rasterize(outline);
  writeFileSync(join(out, `${pictureName(id)}.png`), png(picture));
  console.log(`${pictureName(id)}.png  ${picture.width}×${picture.height}`);
}
