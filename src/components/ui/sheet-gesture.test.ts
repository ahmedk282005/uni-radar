import { sheetOffset, shouldCloseSheet, shouldStartSheetDrag } from "./sheet-gesture";

describe("shouldStartSheetDrag", () => {
  it("starts on a clear downward drag at the top of the content", () => {
    expect(shouldStartSheetDrag(0, 20, 0)).toBe(true);
  });

  it("ignores tiny moves so taps still reach buttons", () => {
    expect(shouldStartSheetDrag(0, 5, 0)).toBe(false);
  });

  it("ignores upward and sideways drags", () => {
    expect(shouldStartSheetDrag(0, -30, 0)).toBe(false);
    expect(shouldStartSheetDrag(40, 20, 0)).toBe(false);
  });

  it("lets the content scroll back up when it is not at the top", () => {
    expect(shouldStartSheetDrag(0, 30, 50)).toBe(false);
  });
});

describe("shouldCloseSheet", () => {
  it("closes after a long drag", () => {
    expect(shouldCloseSheet(150, 0)).toBe(true);
  });

  it("closes after a quick flick", () => {
    expect(shouldCloseSheet(40, 1.2)).toBe(true);
  });

  it("springs back after a short, slow drag", () => {
    expect(shouldCloseSheet(60, 0.2)).toBe(false);
  });

  it("does not close on a flick upwards", () => {
    expect(shouldCloseSheet(-40, 1.5)).toBe(false);
  });
});

describe("sheetOffset", () => {
  it("follows the finger down but never above the resting place", () => {
    expect(sheetOffset(70)).toBe(70);
    expect(sheetOffset(-30)).toBe(0);
  });
});
