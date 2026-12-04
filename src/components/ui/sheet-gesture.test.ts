import { sheetDragOffset, shouldCloseSheet, shouldStartSheetDrag } from "./sheet-gesture";

describe("sheetDragOffset", () => {
  it("follows the finger down when the content was already at the top", () => {
    expect(sheetDragOffset(70, 0)).toBe(70);
  });

  it("stays put while the drag is still scrolling the content back up", () => {
    expect(sheetDragOffset(200, null)).toBe(0);
  });

  it("only counts the part of the drag after the content reached the top", () => {
    expect(sheetDragOffset(250, 180)).toBe(70);
  });

  it("never moves above its resting place", () => {
    expect(sheetDragOffset(-30, 0)).toBe(0);
    expect(sheetDragOffset(100, 150)).toBe(0);
  });
});

describe("shouldCloseSheet", () => {
  it("closes after a long drag", () => {
    expect(shouldCloseSheet(150, 0)).toBe(true);
  });

  it("closes after a quick flick", () => {
    expect(shouldCloseSheet(40, 1200)).toBe(true);
  });

  it("springs back after a short, slow drag", () => {
    expect(shouldCloseSheet(60, 200)).toBe(false);
  });

  it("does not close on a flick upwards", () => {
    expect(shouldCloseSheet(-40, 1500)).toBe(false);
    expect(shouldCloseSheet(0, -1500)).toBe(false);
  });
});

describe("shouldStartSheetDrag (web)", () => {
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
