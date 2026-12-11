import { parseAppearance, resolveScheme } from "./appearance";
import { avatarColor, initials } from "./avatar";
import { AVATAR_COLORS, darkColors, lightColors } from "./colors";
import { contrastRatio } from "./contrast";

describe("parseAppearance", () => {
  it("keeps light and dark", () => {
    expect(parseAppearance("light")).toBe("light");
    expect(parseAppearance("dark")).toBe("dark");
  });

  it("follows the phone for anything else", () => {
    expect(parseAppearance(null)).toBe("system");
    expect(parseAppearance("blue")).toBe("system");
  });
});

describe("resolveScheme", () => {
  it("uses the choice over the phone's setting", () => {
    expect(resolveScheme("light", "dark")).toBe("light");
    expect(resolveScheme("dark", "light")).toBe("dark");
  });

  it("follows the phone, light when it reports nothing", () => {
    expect(resolveScheme("system", "dark")).toBe("dark");
    expect(resolveScheme("system", null)).toBe("light");
  });
});

describe("initials", () => {
  it("takes the first and last word", () => {
    expect(initials("Lena Krüger")).toBe("LK");
    expect(initials("Anna Maria Schmidt")).toBe("AS");
  });

  it("handles one word, extra spaces and lower case", () => {
    expect(initials("  jonas ")).toBe("J");
  });

  it("never returns an empty string", () => {
    expect(initials("   ")).toBe("?");
  });

  it("never cuts an emoji in half", () => {
    // Before the fix, an emoji-only name showed "�" (half an emoji).
    expect(initials("🧜‍♀️")).toBe("🧜‍♀️");
    expect(initials("🐻")).toBe("🐻");
    expect(initials("👍🏽")).toBe("👍🏽");
    expect(initials("🇩🇪")).toBe("🇩🇪");
    expect(initials("❤️")).toBe("❤️");
  });

  it("shows only the emoji when a name starts with one, and skips an emoji at the end", () => {
    expect(initials("🐻 Tom")).toBe("🐻");
    expect(initials("Tom 🐻")).toBe("T");
    expect(initials("Lena 🐻 Krüger")).toBe("LK");
  });

  it("keeps letters with separately typed accents whole", () => {
    expect(initials("e\u0301mile")).toBe("E\u0301");
  });
});

describe("avatarColor", () => {
  it("is stable for the same id and from the palette", () => {
    const id = "6f1c2b9e-0000-4000-8000-000000000001";
    expect(avatarColor(id)).toBe(avatarColor(id));
    expect(AVATAR_COLORS).toContain(avatarColor(id));
  });
});

describe("contrastRatio", () => {
  it("matches the known extremes", () => {
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1);
  });
});

// Field labels and hints must stay readable (WCAG AA, 4.5:1) wherever they sit, in both modes.
describe.each([
  ["light", lightColors],
  ["dark", darkColors],
])("%s mode text contrast", (_mode, colors) => {
  it.each(["background", "surface", "surfaceMuted"] as const)("text and textMuted on %s", (bg) => {
    expect(contrastRatio(colors.text, colors[bg])).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.textMuted, colors[bg])).toBeGreaterThanOrEqual(4.5);
  });

  // Controls (WCAG 1.4.11) need 3:1: the off switch track, and its thumb on that track.
  it.each(["background", "surface", "surfaceMuted"] as const)("an off switch on %s", (bg) => {
    expect(contrastRatio(colors.controlOff, colors[bg])).toBeGreaterThanOrEqual(3);
  });
  it("the off switch thumb on its track", () => {
    expect(contrastRatio(colors.controlOffThumb, colors.controlOff)).toBeGreaterThanOrEqual(3);
  });

  // The radar's hero: white text on it, and its colour as the text of the white selected switch part.
  it("text on the radar's hero", () => {
    expect(contrastRatio(colors.onHero, colors.hero)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(colors.hero, colors.onHero)).toBeGreaterThanOrEqual(4.5);
  });
});
