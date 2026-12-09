// The radar's card and the Settings switch both show "Show my building"; the Settings tab stays
// mounted, so it has to hear about a change made on the radar instead of reading once.
import { isBuildingSharingOn, setBuildingSharing, subscribeBuildingSharing } from "./building-storage";

jest.mock("@/lib/install-local-storage", () => ({}));

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
};

beforeEach(() => store.clear());

test("listeners hear every change and see the new value", () => {
  const seen: boolean[] = [];
  const unsubscribe = subscribeBuildingSharing(() => seen.push(isBuildingSharingOn("me")));
  setBuildingSharing("me", true);
  setBuildingSharing("me", false);
  expect(seen).toEqual([true, false]);
  unsubscribe();
  setBuildingSharing("me", true);
  expect(seen).toEqual([true, false]);
});

test("sharing turned on by one account is off for another", () => {
  setBuildingSharing("me", true);
  expect(isBuildingSharingOn("me")).toBe(true);
  expect(isBuildingSharingOn("someone-else")).toBe(false);
});
