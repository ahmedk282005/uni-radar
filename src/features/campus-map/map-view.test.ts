import { MAX_SCALE, clampView, doubleTapView, fitView, moveBy, zoomAt } from "./map-view";

const content = { width: 300, height: 600 };
const viewport = { width: 400, height: 600 };

describe("fitView", () => {
  it("centres the whole campus", () => {
    expect(fitView(content, viewport)).toEqual({ scale: 1, x: 50, y: 0 });
  });
});

describe("zoomAt", () => {
  it("keeps the point under the fingers where it is", () => {
    const view = zoomAt(fitView(content, viewport), { x: 200, y: 300 }, 2, content, viewport);
    expect(view.scale).toBe(2);
    // The map point that was at (200, 300) is (150, 300); it's still at 200, 300.
    expect(view.x + 2 * 150).toBeCloseTo(200);
    expect(view.y + 2 * 300).toBeCloseTo(300);
  });

  it("stops at the closest zoom and at the whole campus", () => {
    expect(zoomAt(fitView(content, viewport), { x: 200, y: 300 }, 10, content, viewport).scale).toBe(MAX_SCALE);
    expect(zoomAt(fitView(content, viewport), { x: 200, y: 300 }, 0.2, content, viewport)).toEqual(fitView(content, viewport));
  });
});

describe("moveBy / clampView", () => {
  it("can't drag the map off screen", () => {
    const zoomed = zoomAt(fitView(content, viewport), { x: 200, y: 300 }, 2, content, viewport);
    const far = moveBy(zoomed, 5000, 5000, content, viewport);
    expect(far.x).toBe(0);
    expect(far.y).toBe(0);
    const other = moveBy(zoomed, -5000, -5000, content, viewport);
    expect(other.x).toBe(400 - 600);
    expect(other.y).toBe(600 - 1200);
  });

  it("keeps a map narrower than the screen centred", () => {
    expect(clampView({ scale: 1, x: -80, y: 0 }, content, viewport).x).toBe(50);
  });
});

describe("doubleTapView", () => {
  it("zooms in at the tap, then back out", () => {
    const zoomed = doubleTapView(fitView(content, viewport), { x: 200, y: 300 }, content, viewport);
    expect(zoomed.scale).toBeCloseTo(2.2);
    expect(doubleTapView(zoomed, { x: 10, y: 10 }, content, viewport)).toEqual(fitView(content, viewport));
  });
});
