import type { StatusWriteResult } from "@/features/presence/my-status";
import type { SharedStatus } from "@/features/presence/types";

import {
  applySyncResult,
  decideSync,
  recordFor,
  withCampusStatus,
  type DetectionRecord,
  type SyncAction,
  type SyncResult,
} from "./sync-decision";

// Passed in rather than imported, so the tests can use fakes instead of Supabase and storage.
export type SyncDeps = {
  getSignedInUserId: () => Promise<string | null>;
  loadRecord: () => DetectionRecord | null;
  storeRecord: (record: DetectionRecord) => void;
  saveCampusStatus: (userId: string, status: SharedStatus) => Promise<StatusWriteResult>;
  refreshAtUni: (userId: string) => Promise<StatusWriteResult>;
  isGhostModeOn: () => boolean;
  log: (text: string) => void;
  now: () => Date;
};

const STATUS_TEXT: Record<SharedStatus, string> = {
  at_uni: "at uni",
  not_at_uni: "not at uni",
};

// Brings the server in line with what the campus circles said. `campusStatus` is a new report
// from the circles, if this run was started by one. Never throws: it runs in background tasks,
// where an error has nowhere to go, and anything not saved is simply tried again next run.
export async function syncPresence(deps: SyncDeps, campusStatus: SharedStatus | null): Promise<void> {
  let userId: string | null;
  try {
    userId = await deps.getSignedInUserId();
  } catch (e) {
    // Keep the report, so the next run can still save it.
    const stored = deps.loadRecord();
    if (stored !== null && campusStatus !== null) {
      deps.storeRecord(withCampusStatus(stored, campusStatus, deps.now()));
    }
    deps.log(notSaved(messageOf(e)));
    return;
  }
  if (userId === null) {
    deps.log("Not saved: signed out");
    return;
  }

  let record = recordFor(deps.loadRecord(), userId);
  if (campusStatus !== null) {
    record = withCampusStatus(record, campusStatus, deps.now());
    deps.storeRecord(record);
  }

  // Ghost mode wins (CLAUDE.md privacy rule 4): nothing is sent. The report above is still
  // kept on the phone, so leaving ghost mode can show the right status straight away.
  if (deps.isGhostModeOn()) {
    if (campusStatus !== null) {
      deps.log("Not sent: ghost mode is on");
    }
    return;
  }

  const action = decideSync(record, deps.now());
  if (action.kind === "none") {
    return;
  }

  const result = await runAction(deps, userId, action);
  // Read again: another run may have stored a newer report while this request was running.
  const latest = recordFor(deps.loadRecord(), userId);
  deps.storeRecord(applySyncResult(latest, action, result.kind, deps.now()));
  deps.log(describeOutcome(action, result));
}

type ActionOutcome = { kind: SyncResult; error?: string };

async function runAction(deps: SyncDeps, userId: string, action: SyncAction): Promise<ActionOutcome> {
  try {
    const result =
      action.kind === "save"
        ? await deps.saveCampusStatus(userId, action.status)
        : await deps.refreshAtUni(userId);
    return { kind: result === "ok" ? "ok" : "unchanged" };
  } catch (e) {
    return { kind: "failed", error: messageOf(e) };
  }
}

function describeOutcome(action: SyncAction, outcome: ActionOutcome): string {
  const what = action.kind === "save" ? `Saved: ${STATUS_TEXT[action.status]}` : "Refreshed: still at uni";
  switch (outcome.kind) {
    case "ok":
      return what;
    case "unchanged":
      return action.kind === "save"
        ? "Not saved: ghost mode is on"
        : "Not refreshed: status isn't \"at uni\" (switched by hand?)";
    case "failed":
      return notSaved(outcome.error ?? "unknown error");
  }
}

// Some error messages already end with a full stop ("…try again."), which gave "again.. Will retry".
function notSaved(reason: string): string {
  return `Not saved: ${reason.replace(/\.$/, "")}. Will retry.`;
}

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : "unknown error";
}
