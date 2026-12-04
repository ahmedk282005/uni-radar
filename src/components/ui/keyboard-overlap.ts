// How far (in points) a field's bottom edge reaches into the keyboard, plus a little breathing
// room. 0 when the field is already fully visible above the keyboard.
export function keyboardOverlap(fieldBottom: number, keyboardTop: number, margin = 16): number {
  return Math.max(0, fieldBottom + margin - keyboardTop);
}
