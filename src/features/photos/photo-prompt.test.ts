import { hasSeenPhotoPrompt, markPhotoPromptSeen, shouldShowPhotoPrompt } from "./photo-prompt";

jest.mock("@/lib/install-local-storage", () => ({}));

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
};

describe("shouldShowPhotoPrompt", () => {
  const ready = { isLoaded: true, hasPhoto: false, hasPeople: true, alreadySeen: false };

  it("suggests a photo to someone with friends or groups and no photo yet", () => {
    expect(shouldShowPhotoPrompt(ready)).toBe(true);
  });

  it("waits until the server has answered", () => {
    expect(shouldShowPhotoPrompt({ ...ready, isLoaded: false })).toBe(false);
  });

  it("doesn't ask people who already have a photo", () => {
    expect(shouldShowPhotoPrompt({ ...ready, hasPhoto: true })).toBe(false);
  });

  it("waits for someone who would see it", () => {
    expect(shouldShowPhotoPrompt({ ...ready, hasPeople: false })).toBe(false);
  });

  it("asks only once", () => {
    expect(shouldShowPhotoPrompt({ ...ready, alreadySeen: true })).toBe(false);
  });
});

describe("photo prompt memory", () => {
  beforeEach(() => store.clear());

  it("remembers each account separately", () => {
    expect(hasSeenPhotoPrompt("alice")).toBe(false);
    markPhotoPromptSeen("alice");
    markPhotoPromptSeen("alice");
    expect(hasSeenPhotoPrompt("alice")).toBe(true);
    expect(hasSeenPhotoPrompt("bob")).toBe(false);
  });

  it("starts over when the stored value is broken", () => {
    localStorage.setItem("uni-radar.photo-prompt-seen", "{not json");
    expect(hasSeenPhotoPrompt("alice")).toBe(false);
    markPhotoPromptSeen("alice");
    expect(hasSeenPhotoPrompt("alice")).toBe(true);
  });
});
