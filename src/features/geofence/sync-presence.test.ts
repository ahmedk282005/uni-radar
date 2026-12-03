import type { SharedStatus } from "@/features/presence/types";

import { REFRESH_AFTER_MS, type DetectionRecord } from "./sync-decision";
import { syncPresence, type SyncDeps } from "./sync-presence";

// A fake phone + server: storage is a variable, the server a list of calls.
function makeWorld(options: { userId?: string | null; offline?: boolean; serverStatus?: string } = {}) {
  let now = new Date("2026-12-03T10:00:00Z");
  let stored: DetectionRecord | null = null;
  const calls: string[] = [];
  const log: string[] = [];
  let serverStatus = options.serverStatus ?? "not_at_uni";
  let offline = options.offline ?? false;
  let ghost = false;
  const userId = options.userId === undefined ? "me" : options.userId;

  const deps: SyncDeps = {
    getSignedInUserId: async () => {
      if (offline) throw new Error("Couldn't check the sign-in (offline?)");
      return userId;
    },
    loadRecord: () => stored,
    storeRecord: (r) => {
      stored = r;
    },
    saveCampusStatus: async (_id, status: SharedStatus) => {
      calls.push(`save ${status}`);
      if (offline) throw new Error("network");
      if (serverStatus === "hidden") return "unchanged";
      serverStatus = status;
      return "ok";
    },
    refreshAtUni: async () => {
      calls.push("refresh");
      if (offline) throw new Error("network");
      return serverStatus === "at_uni" ? "ok" : "unchanged";
    },
    isGhostModeOn: () => ghost,
    log: (text) => log.push(text),
    now: () => now,
  };

  return {
    deps,
    calls,
    log,
    get stored() {
      return stored;
    },
    get serverStatus() {
      return serverStatus;
    },
    setServerStatus: (s: string) => (serverStatus = s),
    setOffline: (v: boolean) => (offline = v),
    setGhost: (v: boolean) => (ghost = v),
    advance: (ms: number) => (now = new Date(now.getTime() + ms)),
  };
}

describe("syncPresence", () => {
  it("saves an arrival and then stays quiet while nothing changes", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    await syncPresence(w.deps, "at_uni");
    await syncPresence(w.deps, null);
    expect(w.calls).toEqual(["save at_uni"]);
    expect(w.serverStatus).toBe("at_uni");
    expect(w.log).toEqual(["Saved: at uni"]);
  });

  it("saves a departure the server doesn't have yet", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    await syncPresence(w.deps, "not_at_uni");
    expect(w.calls).toEqual(["save at_uni", "save not_at_uni"]);
    expect(w.serverStatus).toBe("not_at_uni");
  });

  it("retries a save that failed offline on the next run, without a new report", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    w.setOffline(true);
    await syncPresence(w.deps, "not_at_uni");
    expect(w.serverStatus).toBe("at_uni");
    expect(w.log.at(-1)).toMatch(/Will retry/);

    w.setOffline(false);
    await syncPresence(w.deps, null);
    expect(w.serverStatus).toBe("not_at_uni");
  });

  it("keeps a report that arrived while the sign-in couldn't be checked", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    w.setOffline(true);
    await syncPresence(w.deps, "not_at_uni");
    expect(w.stored?.campus).toBe("not_at_uni");
  });

  it("doesn't override the manual switch with a report that didn't change", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "not_at_uni");
    // The user switches to "at uni" by hand (e.g. at a building outside the circles).
    w.setServerStatus("at_uni");
    w.advance(REFRESH_AFTER_MS * 2);
    await syncPresence(w.deps, "not_at_uni");
    expect(w.serverStatus).toBe("at_uni");
  });

  it("lets a real arrival or departure override the manual switch", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "not_at_uni");
    w.setServerStatus("at_uni");
    await syncPresence(w.deps, "at_uni");
    await syncPresence(w.deps, "not_at_uni");
    expect(w.serverStatus).toBe("not_at_uni");
  });

  it("refreshes 'at uni' at most once per interval while on campus", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    w.advance(REFRESH_AFTER_MS / 2);
    await syncPresence(w.deps, "at_uni");
    w.advance(REFRESH_AFTER_MS / 2);
    await syncPresence(w.deps, "at_uni");
    await syncPresence(w.deps, "at_uni");
    expect(w.calls).toEqual(["save at_uni", "refresh"]);
  });

  it("never un-hides: with ghost mode on, a report is dropped instead of retried", async () => {
    const w = makeWorld({ serverStatus: "hidden" });
    await syncPresence(w.deps, "at_uni");
    await syncPresence(w.deps, null);
    expect(w.serverStatus).toBe("hidden");
    expect(w.calls).toEqual(["save at_uni"]);
    expect(w.log).toEqual(["Not saved: ghost mode is on"]);
  });

  it("does nothing when signed out", async () => {
    const w = makeWorld({ userId: null });
    await syncPresence(w.deps, "at_uni");
    expect(w.calls).toEqual([]);
    expect(w.log).toEqual(["Not saved: signed out"]);
  });

  it("starts fresh for another account on the same phone", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    const other = makeWorld({ userId: "someone-else" });
    other.deps.loadRecord = w.deps.loadRecord;
    await syncPresence(other.deps, null);
    expect(other.calls).toEqual([]);
  });

  it("sends nothing while ghost mode is on, but keeps the report for later", async () => {
    const w = makeWorld();
    await syncPresence(w.deps, "at_uni");
    w.setGhost(true);
    await syncPresence(w.deps, "not_at_uni");
    await syncPresence(w.deps, null);
    expect(w.calls).toEqual(["save at_uni"]);
    expect(w.log[w.log.length - 1]).toBe("Not sent: ghost mode is on");
    expect(w.stored?.campus).toBe("not_at_uni");
  });
});
