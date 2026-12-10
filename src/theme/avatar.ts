import { AVATAR_COLORS } from "./colors";

// "Lena Krüger" → "LK", "jonas" → "J". Up to two letters, from the first and last word.
// A name that starts with an emoji ("🧜‍♀️", "🐻 Tom") shows just that emoji: two letters fit
// the circle, an emoji plus a letter doesn't, and the emoji is clearly the person's pick.
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter((word) => word.length > 0);
  if (words.length === 0) {
    return "?";
  }
  const first = firstCharacter(words[0]);
  if (isEmoji(first)) {
    return first;
  }
  const lastWord = words.length > 1 ? firstCharacter(words[words.length - 1]) : "";
  const last = isEmoji(lastWord) ? "" : lastWord;
  return (first + last).toUpperCase();
}

// The first character as a person sees it. word[0] would cut an emoji in half: JavaScript
// strings count UTF-16 pieces, and most emojis are two pieces (a "surrogate pair"), so half of
// one is an invalid character that phones draw as "�". Some emojis are several emojis glued
// together (🧜 + zero-width joiner + ♀ = 🧜‍♀️, or 👍 + skin tone), so we keep the glue and
// whatever it holds. Hand-written instead of Intl.Segmenter because Hermes (the app's
// JavaScript engine) doesn't reliably have Segmenter.
function firstCharacter(word: string): string {
  const codePoints = Array.from(word); // splits by code point, so pairs stay whole
  let result = codePoints[0] ?? "";
  let i = 1;
  // Two regional-indicator letters make one flag (🇩 + 🇪 = 🇩🇪).
  if (isRegionalIndicator(result) && codePoints[i] !== undefined && isRegionalIndicator(codePoints[i])) {
    result += codePoints[i];
    i += 1;
  }
  while (i < codePoints.length) {
    const next = codePoints[i];
    if (next === ZERO_WIDTH_JOINER && codePoints[i + 1] !== undefined) {
      result += next + codePoints[i + 1];
      i += 2;
    } else if (isAttachment(next)) {
      result += next;
      i += 1;
    } else {
      break;
    }
  }
  return result;
}

const ZERO_WIDTH_JOINER = "\u200D";

// Pieces that attach to the character before them instead of standing alone.
function isAttachment(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return (
    (code >= 0x0300 && code <= 0x036f) || // accents typed separately (e + ´)
    (code >= 0xfe00 && code <= 0xfe0f) || // "draw as emoji" / "draw as text" selectors
    (code >= 0x1f3fb && code <= 0x1f3ff) || // skin tones
    code === 0x20e3 || // keycap frame (1️⃣)
    (code >= 0xe0020 && code <= 0xe007f) // tag letters (England / Scotland flags)
  );
}

function isRegionalIndicator(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return code >= 0x1f1e6 && code <= 0x1f1ff;
}

// Good enough for avatars: the blocks where emojis live, plus anything built with emoji glue.
function isEmoji(char: string): boolean {
  if (char.includes(ZERO_WIDTH_JOINER) || char.includes("\uFE0F")) {
    return true;
  }
  const code = char.codePointAt(0) ?? 0;
  return (code >= 0x1f000 && code <= 0x1faff) || (code >= 0x2300 && code <= 0x27bf) || (code >= 0x2b00 && code <= 0x2bff);
}

// The same person always gets the same colour, on every phone: picked from their user id, not
// their name (which they can change).
export function avatarColor(userId: string): string {
  let hash = 0;
  for (const char of userId) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
