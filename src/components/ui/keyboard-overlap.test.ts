import { keyboardOverlap } from "./keyboard-overlap";

describe("keyboardOverlap", () => {
  it("is 0 when the field sits well above the keyboard", () => {
    expect(keyboardOverlap(300, 500)).toBe(0);
  });

  it("keeps a margin between the field and the keyboard", () => {
    expect(keyboardOverlap(490, 500)).toBe(6);
  });

  it("scrolls a field hidden behind the keyboard back into view", () => {
    expect(keyboardOverlap(700, 500)).toBe(216);
  });
});
