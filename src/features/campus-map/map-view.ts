// Zooming and moving the campus map (#125). Pure maths, run on every frame of a pinch or drag
// (worklets), and tested without a phone.
//
// The map is drawn at "fit" size (the whole campus in the viewport) and then shown at
// `scale` × that size, shifted by (x, y) points from the viewport's top left corner. A point p
// on the fitted map appears at (x + scale·p.x, y + scale·p.y).

export type MapView = { scale: number; x: number; y: number };
export type Size = { width: number; height: number };

export const MIN_SCALE = 1;
// Three times closer is enough to tell neighbouring buildings apart on a small phone, and the
// pictures (4 pixels per metre) still look sharp.
export const MAX_SCALE = 3;
// What a double tap zooms to.
export const TAP_SCALE = 2.2;

// The whole campus, centred.
export function fitView(content: Size, viewport: Size): MapView {
  "worklet";
  return { scale: 1, x: (viewport.width - content.width) / 2, y: (viewport.height - content.height) / 2 };
}

// Keeps the map on screen: smaller than the viewport it's centred, bigger it can't be dragged
// further than its edge.
export function clampView(view: MapView, content: Size, viewport: Size): MapView {
  "worklet";
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale));
  const along = (offset: number, length: number, room: number) => {
    const shown = length * scale;
    return shown <= room ? (room - shown) / 2 : Math.min(0, Math.max(room - shown, offset));
  };
  return { scale, x: along(view.x, content.width, viewport.width), y: along(view.y, content.height, viewport.height) };
}

// Zooms by `factor` around a point of the viewport (the fingers' middle), so what's under the
// fingers stays under them.
export function zoomAt(view: MapView, focal: { x: number; y: number }, factor: number, content: Size, viewport: Size): MapView {
  "worklet";
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
  const ratio = scale / view.scale;
  return clampView(
    { scale, x: focal.x - (focal.x - view.x) * ratio, y: focal.y - (focal.y - view.y) * ratio },
    content,
    viewport,
  );
}

// Moves the map by a finger's drag.
export function moveBy(view: MapView, dx: number, dy: number, content: Size, viewport: Size): MapView {
  "worklet";
  return clampView({ scale: view.scale, x: view.x + dx, y: view.y + dy }, content, viewport);
}

// A double tap: closer at the tapped point, or back to the whole campus when already zoomed in.
export function doubleTapView(view: MapView, point: { x: number; y: number }, content: Size, viewport: Size): MapView {
  "worklet";
  if (view.scale > MIN_SCALE + 0.05) {
    return fitView(content, viewport);
  }
  return zoomAt(view, point, TAP_SCALE / view.scale, content, viewport);
}
