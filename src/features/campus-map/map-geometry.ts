// The campus map's shapes (#125), worked out from the building outlines already in the app
// (src/constants/campus-buildings.ts, OpenStreetMap). Pure maths with relative imports only, so
// scripts/render-campus-map.ts can use exactly the same numbers when it draws the buildings.
//
// The map is flat and north up, in metres: x grows east, y grows south (like the screen). TUHH's
// main campus is about 250 m wide and 570 m tall, which suits a phone held upright.

import { CAMPUS_BUILDINGS, UNNAMED_ANNEX } from "../../constants/campus-buildings";

export type LatLng = readonly [number, number];
export type MapPoint = { x: number; y: number };
export type MapBox = { x: number; y: number; width: number; height: number };

// Near the middle of the campus. Any nearby point works: it only moves the numbers, not the shapes.
const ORIGIN = { lat: 53.4613, lng: 9.9693 };
const METRES_PER_DEGREE = 111_320;
const METRES_PER_DEGREE_LNG = METRES_PER_DEGREE * Math.cos((ORIGIN.lat * Math.PI) / 180);

// How finely the building pictures are drawn: 4 pixels per metre, sharp up to the map's largest
// zoom on a phone screen (3 pixels per point).
export const PIXELS_PER_METRE = 4;

// Room around the outermost buildings.
const PADDING_M = 14;

// One position on the map, in metres from ORIGIN. Over a few hundred metres the earth is flat
// enough for this simple projection.
export function toMapPoint([lat, lng]: LatLng): MapPoint {
  return { x: (lng - ORIGIN.lng) * METRES_PER_DEGREE_LNG, y: (ORIGIN.lat - lat) * METRES_PER_DEGREE };
}

export function toMapOutline(outline: readonly LatLng[]): MapPoint[] {
  return outline.map(toMapPoint);
}

// The box around an outline, widened to whole pixels of the building's picture, so the picture
// (exactly box × PIXELS_PER_METRE pixels) sits on the map without stretching.
export function pictureBox(outline: readonly LatLng[]): MapBox {
  const points = toMapOutline(outline);
  const left = Math.floor(Math.min(...points.map((p) => p.x)) * PIXELS_PER_METRE) / PIXELS_PER_METRE;
  const top = Math.floor(Math.min(...points.map((p) => p.y)) * PIXELS_PER_METRE) / PIXELS_PER_METRE;
  const right = Math.ceil(Math.max(...points.map((p) => p.x)) * PIXELS_PER_METRE) / PIXELS_PER_METRE;
  const bottom = Math.ceil(Math.max(...points.map((p) => p.y)) * PIXELS_PER_METRE) / PIXELS_PER_METRE;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

// The whole map: every building and the unnamed annex, with some room around them.
export function campusBounds(): MapBox {
  const boxes = [...CAMPUS_BUILDINGS.map((building) => pictureBox(building.outline)), pictureBox(UNNAMED_ANNEX)];
  const left = Math.min(...boxes.map((box) => box.x)) - PADDING_M;
  const top = Math.min(...boxes.map((box) => box.y)) - PADDING_M;
  const right = Math.max(...boxes.map((box) => box.x + box.width)) + PADDING_M;
  const bottom = Math.max(...boxes.map((box) => box.y + box.height)) + PADDING_M;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

// Whether a point is inside an outline (even-odd rule).
export function isInside(point: MapPoint, outline: readonly MapPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i];
    const b = outline[j];
    if (a.y > point.y !== b.y > point.y && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function distanceToEdges(point: MapPoint, outline: readonly MapPoint[]): number {
  let best = Infinity;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[j];
    const b = outline[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length));
    best = Math.min(best, Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy)));
  }
  return best;
}

// Where a building's letter and number go: the point deepest inside it, so the label sits on the
// building even when it's curved (E, H) or L-shaped (K, M), where the middle of its box or its
// centre of mass can be outside. A search every `step` metres is plenty for a label.
export function labelPoint(outline: readonly LatLng[], step: number = 2): MapPoint {
  const points = toMapOutline(outline);
  const box = pictureBox(outline);
  let best: MapPoint = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  let bestDistance = -1;
  for (let y = box.y + step / 2; y < box.y + box.height; y += step) {
    for (let x = box.x + step / 2; x < box.x + box.width; x += step) {
      const point = { x, y };
      if (isInside(point, points)) {
        const distance = distanceToEdges(point, points);
        if (distance > bestDistance) {
          bestDistance = distance;
          best = point;
        }
      }
    }
  }
  return best;
}

// The name of a building's picture file: "C/D" → "C-D".
export function pictureName(buildingId: string): string {
  return buildingId.replace(/[^A-Za-z0-9]/g, "-");
}
