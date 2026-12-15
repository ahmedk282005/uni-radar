// The numbers and small pure steps behind adding a profile photo (#321), kept apart from the
// picker and image libraries so they can be unit-tested.

// Photos are stored as one 512 × 512 JPEG: sharp on the biggest avatar (the radar's centre)
// and small enough to load quickly on mobile data.
export const PHOTO_SIDE = 512;

// The server refuses files over 200 KB (204,800 bytes, the bucket's limit). A little room left
// for safety, so a photo is never rejected only for being a few bytes too big.
export const MAX_PHOTO_BYTES = 195 * 1024;

// JPEG quality tried one after the other until the photo fits (1 = best). A 512 px face is
// usually 40–90 KB at 0.7; the lower steps only matter for very busy pictures.
export const JPEG_QUALITIES: readonly number[] = [0.7, 0.55, 0.4, 0.25];

export type CropRect = { originX: number; originY: number; width: number; height: number };

// The biggest square in the middle of a picture. The phone's own cropper already returns a
// square on Android and iPhone; this makes sure the result is square anyway (e.g. when the
// cropper is skipped), so faces are never squashed on the round avatars.
export function centeredSquare(width: number, height: number): CropRect {
  if (!(width > 0) || !(height > 0)) {
    throw new Error("The picture has no size.");
  }
  const side = Math.floor(Math.min(width, height));
  return {
    originX: Math.floor((width - side) / 2),
    originY: Math.floor((height - side) / 2),
    width: side,
    height: side,
  };
}

// The side length to save: 512 px, or less if the picture itself is smaller (never blown up).
export function savedSide(squareSide: number): number {
  return Math.min(PHOTO_SIDE, Math.floor(squareSide));
}

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const BASE64_VALUES: ReadonlyMap<string, number> = new Map([...BASE64_ALPHABET].map((char, index) => [char, index]));

// The image library hands the saved JPEG over as Base64 text; this turns it back into bytes.
// Written out here because React Native has no Buffer and atob() works on text, not bytes.
export function base64ToBytes(base64: string): Uint8Array {
  // Some platforms add line breaks or a "data:image/jpeg;base64," prefix.
  const clean = base64.replace(/^data:[^,]*,/, "").replace(/[\s=]/g, "");
  if (clean.length % 4 === 1) {
    throw new Error("Not valid Base64.");
  }
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let byteIndex = 0;
  let buffer = 0;
  let bits = 0;
  for (const char of clean) {
    const value = BASE64_VALUES.get(char);
    if (value === undefined) {
      throw new Error("Not valid Base64.");
    }
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[byteIndex] = (buffer >> bits) & 0xff;
      byteIndex += 1;
    }
  }
  return bytes;
}
