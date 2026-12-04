// Pure rules for dragging a sheet down to close it, kept apart from the component so they can be
// unit-tested without touch events.

// How far (in points) the finger must move down before the sheet takes over the touch. Smaller
// moves stay taps, so buttons and text fields inside the sheet keep working.
export const START_DISTANCE = 10;
// A mostly sideways move this long is not a "close" drag (e.g. a row of chips that scrolls).
export const SIDEWAYS_LIMIT = 20;
// Dragged this far down, or flicked this fast (points per second), the sheet closes.
// Otherwise it springs back.
const CLOSE_DISTANCE = 120;
const CLOSE_VELOCITY = 800;

// How far the sheet should sit below its resting place during a drag.
// `translationAtTop` is where the finger was when the content reached its top (null: not yet).
// Until then the drag only scrolls the content back up; after that the sheet follows the finger.
// It never moves above its resting place.
export function sheetDragOffset(translationY: number, translationAtTop: number | null): number {
  if (translationAtTop === null) return 0;
  return Math.max(0, translationY - translationAtTop);
}

// `offset` is how far the sheet itself moved, `velocityY` how fast the finger was going down.
export function shouldCloseSheet(offset: number, velocityY: number): boolean {
  return offset > CLOSE_DISTANCE || (offset > START_DISTANCE && velocityY > CLOSE_VELOCITY);
}

// Web only (PanResponder): should a move take the touch away from the content? Only a mostly
// downward drag, and only when the content is scrolled to the top: further down, a downward drag
// means "scroll back up", not "close".
export function shouldStartSheetDrag(dx: number, dy: number, scrollOffset: number): boolean {
  return scrollOffset <= 0 && dy > START_DISTANCE && dy > Math.abs(dx) * 1.5;
}
