// Reads the PNG files' sizes, so it needs Node's file functions (only here: the app's own code
// never runs in Node).
/// <reference types="node" />
import { readFileSync } from "fs";
import { join } from "path";

import { CAMPUS_BUILDINGS, UNNAMED_ANNEX } from "@/constants/campus-buildings";

import { PIXELS_PER_METRE, pictureBox, pictureName } from "./map-geometry";
import { BUILDING_PICTURES } from "./map-pictures";

// Width and height from a PNG's header.
function pngSize(name: string): { width: number; height: number } {
  const bytes = readFileSync(join(__dirname, "../../../assets/campus-map", `${name}.png`));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe("campus map pictures", () => {
  it("has a picture for every building", () => {
    expect(Object.keys(BUILDING_PICTURES).sort()).toEqual(CAMPUS_BUILDINGS.map((building) => building.id).sort());
  });

  // A changed outline needs new pictures: node --experimental-strip-types scripts/render-campus-map.mjs
  it("matches the outlines (re-render after changing one)", () => {
    const shapes = [...CAMPUS_BUILDINGS.map((building) => [building.id, building.outline] as const), ["annex", UNNAMED_ANNEX] as const];
    for (const [id, outline] of shapes) {
      const box = pictureBox(outline);
      expect({ id, ...pngSize(pictureName(id)) }).toEqual({
        id,
        width: Math.round(box.width * PIXELS_PER_METRE),
        height: Math.round(box.height * PIXELS_PER_METRE),
      });
    }
  });
});
