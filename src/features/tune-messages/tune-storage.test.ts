import { parseStoredTune, type StoredTune } from "./tune-storage";

const STORED: StoredTune = {
  userId: "00000000-0000-0000-0000-00000000000a",
  url: "https://tune.tuhh.de/qisserver/feed?token=made-up",
  notify: true,
  messages: [{ id: "g1", title: "Hallo", link: null, at: 1 }],
  seenIds: ["g1"],
  checkedAt: 10,
  triedAt: 20,
  problem: "offline",
};

describe("parseStoredTune", () => {
  it("reads back what was saved", () => {
    expect(parseStoredTune(JSON.stringify(STORED))).toEqual(STORED);
  });

  it("is null without a feed or with broken data", () => {
    expect(parseStoredTune(null)).toBeNull();
    expect(parseStoredTune("not json")).toBeNull();
    expect(parseStoredTune(JSON.stringify({ ...STORED, notify: "yes" }))).toBeNull();
  });

  it("never keeps a link that isn't TUNE's", () => {
    expect(parseStoredTune(JSON.stringify({ ...STORED, url: "https://example.com/feed" }))).toBeNull();
  });

  it("drops broken messages and an unknown problem", () => {
    const stored = parseStoredTune(
      JSON.stringify({ ...STORED, messages: [...STORED.messages, { id: 3 }], seenIds: ["g1", 4], problem: "weird" }),
    );
    expect(stored?.messages).toEqual(STORED.messages);
    expect(stored?.seenIds).toEqual(["g1"]);
    expect(stored?.problem).toBeNull();
  });
});
