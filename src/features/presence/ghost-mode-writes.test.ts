// Privacy rule 4 (CLAUDE.md): ghost mode wins. Every way the app writes its own presence row
// must leave a hidden row alone, so neither the switch, automatic detection, a note nor the
// building can un-hide someone. The database can't enforce this (leaving ghost mode is a write
// too), so these tests pin the filters each write sends (#188). They also check that no write
// carries more than the status, the building letter or the note (privacy rule 1).
import { setMyBuilding } from "@/features/building/building-api";

import { turnOffGhostMode, turnOnGhostMode } from "./ghost-mode";
import { refreshAtUni, saveCampusStatus, setMyNote, setMyStatus } from "./my-status";

type Call = { method: string; args: unknown[] };

// A stand-in for supabase.from(...): records every method called on the query and answers like
// a server that changed one row.
let mockCalls: Call[] = [];
let mockChangedRows = 1;

function mockRecordingQuery(): Record<string, unknown> {
  const query: Record<string, unknown> = {};
  for (const method of ["update", "eq", "neq", "select", "overrideTypes", "single"]) {
    query[method] = (...args: unknown[]) => {
      mockCalls.push({ method, args });
      return query;
    };
  }
  // Awaiting the query (the end of every chain) gives the server's answer.
  query.then = (resolve: (value: unknown) => void) =>
    resolve({ data: Array.from({ length: mockChangedRows }, () => ({ user_id: "me" })), error: null });
  return query;
}

jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => {
      mockCalls.push({ method: "from", args: [table] });
      return mockRecordingQuery();
    },
  },
}));
jest.mock("@/lib/install-local-storage", () => ({}));
jest.mock("@/features/notifications/arrival-alerts-api", () => ({ notifyArrival: jest.fn() }));

const filters = () => mockCalls.filter((call) => call.method === "eq" || call.method === "neq").map((call) => [call.method, ...call.args]);
const written = () => mockCalls.filter((call) => call.method === "update").map((call) => call.args[0] as Record<string, unknown>);

// Only these columns may ever be written from the app (the server only gets status, building,
// timestamps, notes and plans).
const WRITABLE = ["status", "building", "note"];

beforeEach(() => {
  mockCalls = [];
  mockChangedRows = 1;
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  };
});

describe("writes that must never touch a hidden row", () => {
  it.each([
    ["the manual switch", () => setMyStatus("me", "at_uni")],
    ["automatic detection, arriving", () => saveCampusStatus("me", "at_uni")],
    ["automatic detection, leaving", () => saveCampusStatus("me", "not_at_uni")],
    ["automatic detection, still on campus", () => refreshAtUni("me")],
  ])("%s skips a hidden row", async (_name, write) => {
    await write();
    expect(mockCalls[0]).toEqual({ method: "from", args: ["presence"] });
    expect(filters()).toContainEqual(["eq", "user_id", "me"]);
    expect(filters()).toContainEqual(["neq", "status", "hidden"]);
  });

  it.each([
    ["a note", () => setMyNote("me", "Library, 2nd floor")],
    ["the building", () => setMyBuilding("me", "I")],
  ])("%s only changes a row that is at uni (so never a hidden one)", async (_name, write) => {
    await write();
    expect(filters()).toContainEqual(["eq", "user_id", "me"]);
    expect(filters()).toContainEqual(["eq", "status", "at_uni"]);
  });

  it("leaving ghost mode only changes a row that is still hidden", async () => {
    await turnOffGhostMode("me", "not_at_uni");
    expect(filters()).toContainEqual(["eq", "status", "hidden"]);
    expect(written()).toEqual([{ status: "not_at_uni", building: null }]);
  });

  it("turning ghost mode on hides the row and drops the building", async () => {
    await turnOnGhostMode("me");
    expect(written()).toEqual([{ status: "hidden", building: null }]);
  });
});

describe("what a write carries", () => {
  it("never more than status, building or note", async () => {
    await setMyStatus("me", "at_uni");
    await saveCampusStatus("me", "not_at_uni");
    await refreshAtUni("me");
    await setMyNote("me", "hi");
    await setMyBuilding("me", "A");
    await turnOnGhostMode("me");
    await turnOffGhostMode("me", "at_uni");
    for (const changes of written()) {
      expect(Object.keys(changes).every((column) => WRITABLE.includes(column))).toBe(true);
    }
  });

  it("the manual switch never sends a building: it has no location", async () => {
    await setMyStatus("me", "at_uni");
    expect(written()).toEqual([{ status: "at_uni", building: null }]);
  });
});

describe("when the hidden row is left alone", () => {
  it("the switch says so instead of pretending it worked", async () => {
    mockChangedRows = 0;
    await expect(setMyStatus("me", "at_uni")).rejects.toThrow("ghost mode is on");
  });

  it("automatic detection reports 'unchanged'", async () => {
    mockChangedRows = 0;
    await expect(saveCampusStatus("me", "at_uni")).resolves.toBe("unchanged");
  });
});
