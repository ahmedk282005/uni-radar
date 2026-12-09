import { cardFromTyped, needsNumberCheck, TYPED_FORMAT } from "./library-card";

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

describe("needsNumberCheck", () => {
  it("asks to check a card saved with the old scanner", () => {
    expect(needsNumberCheck({ isTyped: false })).toBe(true);
  });

  it("stops asking once its owner said the number matches", () => {
    expect(needsNumberCheck({ isTyped: false, isChecked: true })).toBe(false);
  });

  it("never asks about a typed number", () => {
    expect(needsNumberCheck({ isTyped: true })).toBe(false);
  });
});
