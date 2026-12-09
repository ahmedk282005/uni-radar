import { titleVerticalMargin, TUCK_MARGIN } from "./title-tuck";

describe("titleVerticalMargin", () => {
  it("pulls a one-line title back into the padding", () => {
    expect(titleVerticalMargin(true, 1)).toBe(TUCK_MARGIN);
    // Before the first measurement nothing is known: one line, as before.
    expect(titleVerticalMargin(true, 0)).toBe(TUCK_MARGIN);
  });

  it("leaves a wrapped title alone, so it can't overlap what's below", () => {
    expect(titleVerticalMargin(true, 2)).toBe(0);
    expect(titleVerticalMargin(true, 3)).toBe(0);
  });

  it("does nothing without tuck", () => {
    expect(titleVerticalMargin(false, 1)).toBe(0);
    expect(titleVerticalMargin(false, 2)).toBe(0);
  });
});
