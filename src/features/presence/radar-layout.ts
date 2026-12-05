// Where friends sit on the round radar (#74). Pure maths, so it's tested without a phone.
//
// Privacy: a friend's place on the radar must mean nothing. It only follows the order of
// arrival (latest first, as in the list), evenly spaced around the centre, never anything about
// where they are. No randomness either, so nothing looks like a position that moved.

// More than this and the last place becomes a "+3" bubble, so the circle never gets crowded.
export const MAX_ON_RADAR = 6;

// The first friend sits top right, where the sweep starts; the rest follow clockwise.
const START_ANGLE = 35;

export type RadarRing = "middle" | "outer";

export type RadarSlot =
  // `index` points into the friends list (latest arrival first).
  | { kind: "friend"; index: number; ring: RadarRing; angle: number }
  // Everyone who doesn't fit, as one "+n" bubble in the last place.
  | { kind: "more"; count: number; ring: RadarRing; angle: number };

// The places on the radar for `friendCount` friends. Angles in degrees, clockwise from 12
// o'clock. Places alternate between the middle and the outer ring, so neighbours never touch.
export function radarSlots(friendCount: number, max: number = MAX_ON_RADAR): RadarSlot[] {
  const count = Math.max(0, Math.floor(friendCount));
  const places = Math.min(count, max);
  const slots: RadarSlot[] = [];
  for (let i = 0; i < places; i++) {
    const angle = (START_ANGLE + (i * 360) / places) % 360;
    const ring: RadarRing = i % 2 === 0 ? "middle" : "outer";
    const isMore = count > max && i === places - 1;
    slots.push(isMore ? { kind: "more", count: count - (max - 1), ring, angle } : { kind: "friend", index: i, ring, angle });
  }
  return slots;
}

// A point on a ring as an offset from the centre, in screen terms (y grows downwards).
// Rounded to tenths of a point so tests can compare exact numbers. A worklet, so the radar can
// also run it on every frame while a friend moves to a new place (RadarCircle.tsx).
export function pointOnRing(angle: number, radius: number): { x: number; y: number } {
  "worklet";
  const radians = (angle * Math.PI) / 180;
  const round = (value: number) => Math.round(value * 10) / 10 + 0;
  return { x: round(Math.sin(radians) * radius), y: round(-Math.cos(radians) * radius) };
}

// The angle to move to so a face goes the short way round, at most half a turn. `from` is where
// it is now; it may be past 360 or below 0 after earlier moves, and so may the result (on the
// circle it's the same direction as `angle`).
export function nearestTurn(from: number, angle: number): number {
  const delta = ((((angle - from) % 360) + 540) % 360) - 180;
  return from + delta;
}
