// How far TitleWithInfo's `tuck` pulls a title row back into its parent's padding.
//
// The ⓘ's touch area is 44 pt tall, a one-line title only 22 pt, so a row with `tuck` reaches
// 11 pt above and below the text and gets the parent's padding back that way. A title that wraps
// onto two lines is 44 pt tall already: the touch area adds nothing, and pulling the row back
// anyway shrinks it by 22 pt, so the text spills over whatever comes next (German titles such as
// "Freunden sagen, wenn ich ankomme" did exactly that).
export const TUCK_MARGIN = -11;

export function titleVerticalMargin(tuck: boolean, lineCount: number): number {
  return tuck && lineCount <= 1 ? TUCK_MARGIN : 0;
}
