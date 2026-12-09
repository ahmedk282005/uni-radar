import { parseMyAvatar, parseStrangers, strangersLine, strangersPreview } from "./everyone";

describe("parseStrangers", () => {
  it("reads the avatars the database sends", () => {
    expect(parseStrangers([])).toEqual([]);
    expect(parseStrangers([{ avatar: "🦊" }, { avatar: "🐼" }])).toEqual(["🦊", "🐼"]);
  });

  it("keeps an avatar from a newer list: it's still a person", () => {
    expect(parseStrangers([{ avatar: "🦭" }])).toEqual(["🦭"]);
  });

  it("gives null for anything it doesn't understand", () => {
    expect(parseStrangers(null)).toBeNull();
    expect(parseStrangers({ avatar: "🦊" })).toBeNull();
    expect(parseStrangers([{ avatar: null }])).toBeNull();
    expect(parseStrangers([{ name: "Lena" }])).toBeNull();
    expect(parseStrangers([{ avatar: "x".repeat(40) }])).toBeNull();
  });
});

describe("parseMyAvatar", () => {
  it("accepts only avatars from the list", () => {
    expect(parseMyAvatar("🦊")).toBe("🦊");
    expect(parseMyAvatar("💩")).toBeNull();
    expect(parseMyAvatar(null)).toBeNull();
  });
});

describe("strangersPreview", () => {
  it("shows the first three and counts the rest", () => {
    expect(strangersPreview(["🦊", "🐼", "🐸", "🐙", "🦉"])).toEqual({ avatars: ["🦊", "🐼", "🐸"], more: 2 });
    expect(strangersPreview(["🦊"])).toEqual({ avatars: ["🦊"], more: 0 });
  });
});

describe("strangersLine", () => {
  it("counts people you don't know", () => {
    expect(strangersLine(1)).toBe("1 person you don't know");
    expect(strangersLine(28)).toBe("28 people you don't know");
  });
});
