import { sha1Hex } from "./sha1";

describe("sha1Hex", () => {
  it("matches the standard test vectors", () => {
    expect(sha1Hex("")).toBe("DA39A3EE5E6B4B0D3255BFEF95601890AFD80709");
    expect(sha1Hex("abc")).toBe("A9993E364706816ABA3E25717850C26C9CD0D89D");
    expect(sha1Hex("password")).toBe("5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8");
  });

  // Expected values from Python's hashlib.
  it("handles block boundaries and non-ASCII text", () => {
    const cases: [string, string][] = [
      ["a".repeat(55), "C1C8BBDC22796E28C0E15163D20899B65621D65A"],
      ["a".repeat(56), "C2DB330F6083854C99D4B5BFB6E8F29F201BE699"],
      ["a".repeat(64), "0098BA824B5C16427BD7A1122A5A442A25EC644D"],
      ["b".repeat(200), "E3B5368D39B1285D5BDCF51B7FD0FC0AC7D87DF1"],
      ["Straße ☕ 🎓", "DCDD5A59611225BEBD34EA5A93F575E7D2DC49AA"],
    ];
    for (const [text, expected] of cases) {
      expect(sha1Hex(text)).toBe(expected);
    }
  });
});
