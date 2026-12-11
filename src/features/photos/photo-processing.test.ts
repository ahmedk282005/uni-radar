import { readFileSync } from "node:fs";
import { join } from "node:path";

import { base64ToBytes, centeredSquare, JPEG_QUALITIES, MAX_PHOTO_BYTES, PHOTO_SIDE, savedSide } from "./photo-processing";

describe("centeredSquare", () => {
  it("cuts the middle out of a landscape picture", () => {
    expect(centeredSquare(4000, 3000)).toEqual({ originX: 500, originY: 0, width: 3000, height: 3000 });
  });

  it("cuts the middle out of a portrait picture", () => {
    expect(centeredSquare(1080, 1920)).toEqual({ originX: 0, originY: 420, width: 1080, height: 1080 });
  });

  it("keeps a square as it is", () => {
    expect(centeredSquare(512, 512)).toEqual({ originX: 0, originY: 0, width: 512, height: 512 });
  });

  it("stays inside the picture with odd sizes", () => {
    const crop = centeredSquare(1001, 750.5);
    expect(crop.originX + crop.width).toBeLessThanOrEqual(1001);
    expect(crop.originY + crop.height).toBeLessThanOrEqual(750.5);
    expect(crop.width).toBe(crop.height);
  });

  it("refuses a picture without a size", () => {
    expect(() => centeredSquare(0, 100)).toThrow();
    expect(() => centeredSquare(100, Number.NaN)).toThrow();
  });
});

describe("savedSide", () => {
  it("shrinks big pictures to 512 px and never blows small ones up", () => {
    expect(savedSide(3000)).toBe(PHOTO_SIDE);
    expect(savedSide(300)).toBe(300);
  });
});

describe("limits", () => {
  it("stays under the server's 200 KB limit and tries lower quality step by step", () => {
    expect(MAX_PHOTO_BYTES).toBeLessThan(204800);
    expect([...JPEG_QUALITIES].sort((a, b) => b - a)).toEqual([...JPEG_QUALITIES]);
  });
});

describe("base64ToBytes", () => {
  const photo = readFileSync(join(__dirname, "__fixtures__", "gps-photo.jpg"));

  it("gives back exactly the bytes of a real JPEG", () => {
    expect(Buffer.from(base64ToBytes(photo.toString("base64")))).toEqual(photo);
  });

  it("handles every padding length", () => {
    for (const text of ["", "a", "ab", "abc", "abcd", "abcde"]) {
      expect(Buffer.from(base64ToBytes(Buffer.from(text).toString("base64"))).toString()).toBe(text);
    }
  });

  it("ignores line breaks and a data: prefix", () => {
    const encoded = Buffer.from("profile photo").toString("base64");
    const wrapped = `data:image/jpeg;base64,${encoded.slice(0, 8)}\n${encoded.slice(8)}`;
    expect(Buffer.from(base64ToBytes(wrapped)).toString()).toBe("profile photo");
  });

  it("refuses text that isn't Base64", () => {
    expect(() => base64ToBytes("not*base64")).toThrow();
    expect(() => base64ToBytes("abcde")).toThrow();
  });
});
