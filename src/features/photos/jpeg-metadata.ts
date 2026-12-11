// Removes everything from a JPEG file that isn't the picture itself (#321), before a profile
// photo leaves the phone. Phones write a lot into photo files besides the pixels: EXIF (camera
// model, time, and the GPS position where the photo was taken), XMP (the same again as text),
// IPTC, comments, and on iPhones whole extra pictures (depth map, HDR) after the end of the main
// one. The GPS position would break privacy rule 1 (no coordinates on the server), and the server
// can't look inside the file, so this is the one place that makes sure.
//
// The app re-encodes the photo first (expo-image-manipulator makes a fresh, small JPEG), which
// should already drop most of it, but its documentation doesn't promise that. This function
// doesn't rely on it: it keeps only what's needed to draw the picture.
//
// How a JPEG file is built: it starts with the bytes FF D8, then a row of "segments", each
// starting with FF, a type byte and a two-byte length. The picture data itself follows a "start
// of scan" segment (FF DA) and runs until the next FF that isn't escaped (FF 00) or a restart
// mark (FF D0–D7). The file ends with FF D9. Metadata lives in "application" segments (FF E0–EF)
// and comments (FF FE).
//
// Kept: everything needed to decode (tables, frame, scans), JFIF (APP0: pixel density), the ICC
// colour profile (APP2 "ICC_PROFILE": colours only, nothing about the person) and Adobe (APP14:
// how to read the colours of some files). Dropped: every other APPn segment, comments, and
// anything after the end of the picture.

export class NotAJpegError extends Error {
  constructor(reason: string) {
    super(`Not a valid JPEG file: ${reason}`);
    this.name = "NotAJpegError";
  }
}

const START_OF_IMAGE = 0xd8;
const END_OF_IMAGE = 0xd9;
const START_OF_SCAN = 0xda;
const COMMENT = 0xfe;
const APP0 = 0xe0;
const APP2 = 0xe2;
const APP14 = 0xee;
const APP15 = 0xef;

export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== START_OF_IMAGE) {
    throw new NotAJpegError("it doesn't start like one");
  }

  const kept: Uint8Array[] = [bytes.subarray(0, 2)];
  let i = 2;
  for (;;) {
    if (i + 1 >= bytes.length || bytes[i] !== 0xff) {
      throw new NotAJpegError("a segment is broken or the end is missing");
    }
    // Any number of FF bytes may stand before a type byte (padding).
    let markerAt = i;
    while (bytes[markerAt + 1] === 0xff) {
      markerAt += 1;
      if (markerAt + 1 >= bytes.length) {
        throw new NotAJpegError("the end is missing");
      }
    }
    const marker = bytes[markerAt + 1];

    if (marker === END_OF_IMAGE) {
      kept.push(bytes.subarray(markerAt, markerAt + 2));
      break; // Whatever follows (an iPhone's extra pictures, say) is dropped.
    }
    if (marker === START_OF_IMAGE || marker === 0x00) {
      throw new NotAJpegError("unexpected marker");
    }

    // Every other segment has a length (which counts its own two bytes, not the FF and type).
    if (markerAt + 4 > bytes.length) {
      throw new NotAJpegError("a segment is cut off");
    }
    const length = (bytes[markerAt + 2] << 8) | bytes[markerAt + 3];
    const end = markerAt + 2 + length;
    if (length < 2 || end > bytes.length) {
      throw new NotAJpegError("a segment is longer than the file");
    }

    if (marker === START_OF_SCAN) {
      // The picture data runs until the next real marker; keep it with its header.
      const dataEnd = endOfScanData(bytes, end);
      kept.push(bytes.subarray(markerAt, dataEnd));
      i = dataEnd;
      continue;
    }

    if (!isMetadata(marker, bytes.subarray(markerAt + 4, end))) {
      kept.push(bytes.subarray(markerAt, end));
    }
    i = end;
  }

  return concat(kept);
}

// Whether a segment only describes the photo instead of being needed to draw it.
function isMetadata(marker: number, body: Uint8Array): boolean {
  if (marker === COMMENT) {
    return true;
  }
  if (marker < APP0 || marker > APP15) {
    return false;
  }
  if (marker === APP0) {
    return !startsWithText(body, "JFIF\0");
  }
  if (marker === APP2) {
    return !startsWithText(body, "ICC_PROFILE\0");
  }
  if (marker === APP14) {
    return !startsWithText(body, "Adobe");
  }
  return true;
}

// Index of the FF that starts the first marker after the scan's picture data.
function endOfScanData(bytes: Uint8Array, from: number): number {
  let j = from;
  while (j + 1 < bytes.length) {
    if (bytes[j] === 0xff) {
      const next = bytes[j + 1];
      // FF 00 is an escaped FF inside the data; FF D0–D7 are restart marks inside the data.
      if (next !== 0x00 && !(next >= 0xd0 && next <= 0xd7)) {
        return j;
      }
      j += 2;
    } else {
      j += 1;
    }
  }
  throw new NotAJpegError("the picture data has no end");
}

function startsWithText(body: Uint8Array, text: string): boolean {
  if (body.length < text.length) {
    return false;
  }
  for (let k = 0; k < text.length; k += 1) {
    if (body[k] !== text.charCodeAt(k)) {
      return false;
    }
  }
  return true;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}
