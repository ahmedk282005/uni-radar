import { getSignedInUserId } from "@/features/auth/auth-api";
import { isGhostModeOnHere } from "@/features/presence/ghost-mode";
import { refreshAtUni, saveCampusStatus } from "@/features/presence/my-status";
import type { SharedStatus } from "@/features/presence/types";
import { withTimeout } from "@/lib/with-timeout";

import { addLogEntry, loadRecord, storeRecord } from "./detection-storage";
import { syncPresence } from "./sync-presence";

// A background task gets about 15 seconds; a request that hangs without network must not eat
// all of it, or nothing (not even "will retry") gets recorded.
const SIGN_IN_TIMEOUT_MS = 6000;
const SAVE_TIMEOUT_MS = 6000;
const OFFLINE = "no answer from the server (offline?)";

// Each run waits for the one before it. Android can deliver both circles' events at once,
// and two runs reading and writing the record at the same time could lose one of them.
let queue: Promise<void> = Promise.resolve();

// The real phone + Supabase version of syncPresence, for the tasks and the app.
export function runSync(campusStatus: SharedStatus | null): Promise<void> {
  queue = queue.then(() =>
    syncPresence(
      {
        getSignedInUserId: () => withTimeout(getSignedInUserId(), SIGN_IN_TIMEOUT_MS, OFFLINE),
        loadRecord,
        storeRecord,
        saveCampusStatus: (userId, status) =>
          withTimeout(saveCampusStatus(userId, status), SAVE_TIMEOUT_MS, OFFLINE),
        refreshAtUni: (userId) => withTimeout(refreshAtUni(userId), SAVE_TIMEOUT_MS, OFFLINE),
        isGhostModeOn: isGhostModeOnHere,
        log: (text) => addLogEntry(text),
        now: () => new Date(),
      },
      campusStatus,
    ),
  );
  return queue;
}
