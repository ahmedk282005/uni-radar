import { getSignedInUserId } from "@/features/auth/auth-api";
import { addLogEntry, loadRecord } from "@/features/geofence/detection-storage";
import { recordFor } from "@/features/geofence/sync-decision";
import { isGhostModeOnHere } from "@/features/presence/ghost-mode";
import { withTimeout } from "@/lib/with-timeout";

import { setMyBuilding } from "./building-api";
import { buildingOnServer, decideBuildingStep } from "./building-decision";
import { isBuildingSharingOn, loadBuildingRecord, storeBuildingRecord } from "./building-storage";
import { pickBuilding, type BuildingResult } from "./nearest-building";
import { readPosition } from "./read-position";

const SAVE_TIMEOUT_MS = 6000;
const OFFLINE = "no answer from the server (offline?)";

// Shares the building the phone is in, when the person turned that on and the campus circles
// say they're at uni. Runs after each detection sync (geofence events, app opened, background
// re-check). Never throws: like the sync, it runs in background tasks.
export async function updateBuilding(): Promise<void> {
  try {
    const userId = await getSignedInUserId();
    if (userId === null) {
      return;
    }
    const detection = recordFor(loadRecord(), userId);
    const record = loadBuildingRecord(userId);
    const now = new Date();
    const situation = {
      isSharingOn: isBuildingSharingOn(userId),
      isGhostModeOn: isGhostModeOnHere(),
      campus: detection.campus,
      saved: detection.saved,
      savedAt: detection.savedAt,
      record,
      now,
    };
    const step = decideBuildingStep(situation);
    if (step.kind === "none") {
      return;
    }

    const onServer = buildingOnServer(situation);
    let building: string | null = null;
    if (step.kind === "check") {
      let result: BuildingResult | null = null;
      try {
        const reading = await readPosition();
        result = pickBuilding(reading);
        // Only the accuracy and the outcome are logged, never the position.
        addLogEntry(describeResult(result, reading.accuracy));
      } catch (e) {
        addLogEntry(`No building: ${e instanceof Error ? e.message : "no position"}`);
      }
      // No reliable building now: rather show none than an old one that may be wrong.
      building = result?.kind === "building" ? result.building.id : null;
    }

    let sent = onServer;
    if (building !== onServer) {
      try {
        const outcome = await withTimeout(setMyBuilding(userId, building), SAVE_TIMEOUT_MS, OFFLINE);
        sent = outcome === "ok" ? building : null;
        if (outcome === "ok") {
          addLogEntry(building === null ? "Building removed" : `Building shared: ${building}`);
        }
      } catch (e) {
        addLogEntry(`Building not saved: ${e instanceof Error ? e.message : "unknown error"}`);
      }
    }
    storeBuildingRecord({
      userId,
      sent,
      sentAt: now.toISOString(),
      checkedAt: step.kind === "check" ? now.toISOString() : record.checkedAt,
    });
  } catch (e) {
    addLogEntry(`Building check failed: ${e instanceof Error ? e.message : "unknown error"}`);
  }
}

const NO_BUILDING: Record<Extract<BuildingResult, { kind: "none" }>["reason"], string> = {
  inaccurate: "too imprecise",
  between: "between two buildings",
  far: "not at a campus building",
  unnamed: "in the unnamed building next to H",
};

export function describeResult(result: BuildingResult, accuracy: number | null): string {
  const precision = accuracy === null ? "precision unknown" : `±${Math.round(accuracy)} m`;
  if (result.kind === "none") {
    return `No building (${precision}): ${NO_BUILDING[result.reason]}`;
  }
  return `Building ${result.building.id} (${precision}, ${result.inside ? "inside" : "next to it"})`;
}

// For the test walk (detection log screen): one reading and its result, logged and returned,
// without sending anything. Never throws.
export async function checkBuildingHere(): Promise<string> {
  let text: string;
  try {
    const reading = await readPosition();
    text = describeResult(pickBuilding(reading), reading.accuracy);
  } catch (e) {
    text = `No building: ${e instanceof Error ? e.message : "no position"}`;
  }
  addLogEntry(`Test: ${text}`);
  return text;
}
