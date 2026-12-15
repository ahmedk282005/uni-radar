// The privacy check for profile photos (#321): a real JPEG with a GPS position, XMP, a comment
// and an ICC colour profile goes in; only the picture (and its colours) may come out.
import { readFileSync } from "fs";
import { join } from "path";

import { NotAJpegError, stripJpegMetadata } from "./jpeg-metadata";

function fixture(name: string): Uint8Array {
  return new Uint8Array(readFileSync(join(__dirname, "__fixtures__", name)));
}

function contains(bytes: Uint8Array, text: string): boolean {
  return Buffer.from(bytes).includes(Buffer.from(text, "latin1"));
}

// The type bytes of every segment before the picture data, in order.
function markers(bytes: Uint8Array): number[] {
  const found: number[] = [];
  let i = 2;
  while (i + 3 < bytes.length && bytes[i] === 0xff && bytes[i + 1] !== 0xda) {
    found.push(bytes[i + 1]);
    i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
  }
  return found;
}

describe("stripJpegMetadata", () => {
  const photo = fixture("gps-photo.jpg");

  it("starts from a photo that really carries a location (so the test can fail)", () => {
    expect(contains(photo, "Exif\0\0")).toBe(true);
    expect(contains(photo, "CanaryPhone")).toBe(true);
    expect(contains(photo, "GPSLatitude")).toBe(true);
    expect(contains(photo, "canary comment")).toBe(true);
    expect(markers(photo)).toContain(0xe1);
  });

  it("removes EXIF (with the GPS position), XMP and comments", () => {
    const clean = stripJpegMetadata(photo);
    expect(contains(clean, "Exif")).toBe(false);
    expect(contains(clean, "CanaryPhone")).toBe(false);
    expect(contains(clean, "GPS")).toBe(false);
    expect(contains(clean, "ns.adobe.com/xap")).toBe(false);
    expect(contains(clean, "canary comment")).toBe(false);
    expect(markers(clean)).not.toContain(0xe1); // APP1: EXIF and XMP
    expect(markers(clean)).not.toContain(0xfe); // comments
  });

  it("keeps everything needed to draw the picture, unchanged", () => {
    const clean = stripJpegMetadata(photo);
    expect([clean[0], clean[1]]).toEqual([0xff, 0xd8]);
    expect([clean[clean.length - 2], clean[clean.length - 1]]).toEqual([0xff, 0xd9]);
    // JFIF, the colour profile, the tables and the frame stay; so does the scan, byte for byte.
    expect(markers(clean)).toEqual(expect.arrayContaining([0xe0, 0xe2, 0xdb, 0xc0, 0xc4]));
    const scanStart = (bytes: Uint8Array) => Buffer.from(bytes).indexOf(Buffer.from([0xff, 0xda]));
    expect(Buffer.from(clean.subarray(scanStart(clean)))).toEqual(Buffer.from(photo.subarray(scanStart(photo))));
    expect(contains(clean, "ICC_PROFILE")).toBe(true);
    expect(clean.length).toBeLessThan(photo.length);
  });

  it("handles progressive JPEGs, whose picture comes in several scans", () => {
    const progressive = fixture("progressive.jpg");
    expect(contains(progressive, "GPS")).toBe(false); // PIL only writes the EXIF block here…
    expect(contains(progressive, "Exif\0\0")).toBe(true);
    const clean = stripJpegMetadata(progressive);
    expect(contains(clean, "Exif")).toBe(false);
    const scans = (bytes: Uint8Array) => {
      let count = 0;
      for (let i = 0; i + 1 < bytes.length; i += 1) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xda) {
          count += 1;
        }
      }
      return count;
    };
    expect(scans(clean)).toBe(scans(progressive));
    expect(scans(clean)).toBeGreaterThan(1);
    expect([clean[clean.length - 2], clean[clean.length - 1]]).toEqual([0xff, 0xd9]);
  });

  it("drops whatever comes after the end of the picture (an iPhone's extra pictures)", () => {
    const extra = Buffer.concat([Buffer.from(photo), Buffer.from(photo)]);
    const clean = stripJpegMetadata(new Uint8Array(extra));
    expect(clean).toEqual(stripJpegMetadata(photo));
    expect(contains(clean, "GPS")).toBe(false);
  });

  it("does nothing more to a file that is already clean", () => {
    const clean = stripJpegMetadata(photo);
    expect(stripJpegMetadata(clean)).toEqual(clean);
  });

  it("refuses anything that isn't a whole JPEG", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(() => stripJpegMetadata(png)).toThrow(NotAJpegError);
    expect(() => stripJpegMetadata(new Uint8Array())).toThrow(NotAJpegError);
    expect(() => stripJpegMetadata(photo.subarray(0, photo.length - 40))).toThrow(NotAJpegError);
    expect(() => stripJpegMetadata(photo.subarray(0, 300))).toThrow(NotAJpegError);
  });
});
