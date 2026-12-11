import { openCampusOn, peekCampusPart, takeCampusPart } from "./campus-part";

jest.mock("@/lib/install-local-storage", () => ({}));

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => store.set(key, value),
  removeItem: (key: string) => store.delete(key),
};

beforeEach(() => store.clear());

test("the Campus tab opens on the Mensa", () => {
  expect(takeCampusPart()).toBe("mensa");
});

test("the radar's events line opens it on the events, once", () => {
  openCampusOn("events");
  expect(peekCampusPart()).toBe("events");
  expect(takeCampusPart()).toBe("events");
  expect(takeCampusPart()).toBe("mensa");
});

test("a phone that remembered the events or study spaces from before opens on the Mensa after one visit", () => {
  store.set("uni-radar.campus-part", "study");
  expect(takeCampusPart()).toBe("mensa");
});
