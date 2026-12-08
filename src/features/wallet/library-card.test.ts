import { cardFromScan, cardFromTyped, TYPED_FORMAT } from "./library-card";

describe("cardFromScan", () => {
  it("keeps the card's own barcode format", () => {
    expect(cardFromScan("code39", "TUB12345")).toEqual({ ok: true, number: "TUB12345", format: "code39" });
    expect(cardFromScan("codabar", "A40156B")).toEqual({ ok: true, number: "A40156B", format: "codabar" });
  });

  it("refuses QR codes and other 2D codes", () => {
    const result = cardFromScan("qr", "https://example.org");
    expect(result.ok).toBe(false);
  });

  it("refuses what it can't draw again", () => {
    expect(cardFromScan("ean13", "123").ok).toBe(false);
  });
});

describe("cardFromTyped", () => {
  it("drops the spaces cards print between groups of digits", () => {
    expect(cardFromTyped(" 1234 5678 ")).toEqual({ ok: true, number: "12345678", format: TYPED_FORMAT });
  });

  it("writes letters as capitals, like on the card", () => {
    expect(cardFromTyped("0830123x")).toEqual({ ok: true, number: "0830123X", format: TYPED_FORMAT });
  });

  it("asks for a number when the field is empty", () => {
    expect(cardFromTyped("   ").ok).toBe(false);
  });

  it("refuses characters a barcode can't hold", () => {
    expect(cardFromTyped("12ß4").ok).toBe(false);
    expect(cardFromTyped("1".repeat(41)).ok).toBe(false);
  });
});
