// Pure rules for dragging a sheet down to close it, kept apart from the component so they can be
// unit-tested without touch events.

// How far (in points) the finger must move before the sheet takes over the touch. Smaller moves
// stay taps, so buttons and text fields inside the sheet keep working.
const START_DISTANCE = 8;
// Dragged this far down, or flicked this fast (points per millisecond), the sheet closes.
// Otherwise it springs back.
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 0.8;

// Only a mostly-downward drag counts, and only when the content is scrolled to the top: further
// down, a downward drag means "scroll back up", not "close".
export function shouldStartSheetDrag(dx: number, dy: number, scrollOffset: number): boolean {
  return scrollOffset <= 0 && dy > START_DISTANCE && dy > Math.abs(dx) * 1.5;
}

export function shouldCloseSheet(dy: number, vy: number): boolean {
  return dy > CLOSE_DISTANCE || (dy > START_DISTANCE && vy > CLOSE_VELOCITY);
}

// The sheet follows the finger downwards but never moves above its resting place.
export function sheetOffset(dy: number): number {
  return Math.max(0, dy);
}
