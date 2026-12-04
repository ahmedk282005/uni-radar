import { parseAppearance, resolveScheme } from "./appearance";
import { avatarColor, initials } from "./avatar";
import { AVATAR_COLORS } from "./colors";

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
});

describe("avatarColor", () => {
  it("is stable for the same id and from the palette", () => {
    const id = "6f1c2b9e-0000-4000-8000-000000000001";
    expect(avatarColor(id)).toBe(avatarColor(id));
    expect(AVATAR_COLORS).toContain(avatarColor(id));
  });
});
