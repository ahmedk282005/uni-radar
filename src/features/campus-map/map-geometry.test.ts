import { CAMPUS_BUILDINGS } from "@/constants/campus-buildings";

import { campusBounds, isInside, labelPoint, PIXELS_PER_METRE, pictureBox, pictureName, toMapOutline, toMapPoint } from "./map-geometry";

describe("toMapPoint", () => {
  it("puts north up and east right, in metres", () => {
    const origin = toMapPoint([53.4613, 9.9693]);
    expect(origin.x).toBeCloseTo(0);
    expect(origin.y).toBeCloseTo(0);
    // 0.001° north is about 111 m up (y shrinks), 0.001° east about 66 m right at this latitude.
    expect(toMapPoint([53.4623, 9.9693]).y).toBeCloseTo(-111.3, 1);
    expect(toMapPoint([53.4613, 9.9703]).x).toBeCloseTo(66.3, 1);
  });
});

describe("campusBounds", () => {
  it("is a tall map, about 280 × 600 m with the room around it", () => {
    const bounds = campusBounds();
    expect(bounds.width).toBeGreaterThan(250);
    expect(bounds.width).toBeLessThan(300);
    expect(bounds.height).toBeGreaterThan(570);
    expect(bounds.height).toBeLessThan(630);
  });

  it("holds every building", () => {
    const bounds = campusBounds();
    for (const building of CAMPUS_BUILDINGS) {
      const box = pictureBox(building.outline);
      expect(box.x).toBeGreaterThanOrEqual(bounds.x);
      expect(box.y).toBeGreaterThanOrEqual(bounds.y);
      expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
      expect(box.y + box.height).toBeLessThanOrEqual(bounds.y + bounds.height);
    }
  });
});

describe("pictureBox", () => {
  it("covers whole pixels of the building's picture", () => {
    for (const building of CAMPUS_BUILDINGS) {
      const box = pictureBox(building.outline);
      expect(Number.isInteger(Math.round(box.width * PIXELS_PER_METRE * 1000) / 1000)).toBe(true);
      expect(Number.isInteger(Math.round(box.height * PIXELS_PER_METRE * 1000) / 1000)).toBe(true);
    }
  });
});

describe("labelPoint", () => {
  it("is inside every building, also the curved and L-shaped ones", () => {
    for (const building of CAMPUS_BUILDINGS) {
      expect(isInside(labelPoint(building.outline), toMapOutline(building.outline))).toBe(true);
    }
  });
});

describe("isInside", () => {
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ];
  it("tells inside from outside", () => {
    expect(isInside({ x: 5, y: 5 }, square)).toBe(true);
    expect(isInside({ x: 15, y: 5 }, square)).toBe(false);
  });
});

describe("pictureName", () => {
  it("makes a file name from a building id", () => {
    expect(pictureName("H")).toBe("H");
    expect(pictureName("C/D")).toBe("C-D");
  });
});
