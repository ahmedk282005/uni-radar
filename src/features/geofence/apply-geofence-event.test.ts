import { INNER_CIRCLE_ID, OUTER_CIRCLE_ID } from "@/constants/campus";

import { applyGeofenceEvent } from "./apply-geofence-event";

// jest.fn creates a fake function that remembers how it was called.
function makeFakeActions(userId: string | null) {
  return {
    getSignedInUserId: jest.fn(async () => userId),
    saveStatus: jest.fn(async () => {}),
  };
}

describe("applyGeofenceEvent", () => {
  test("arriving saves at uni for the signed-in user", async () => {
    const actions = makeFakeActions("user-1");
    expect(await applyGeofenceEvent("enter", INNER_CIRCLE_ID, actions)).toBe("saved");
    expect(actions.saveStatus).toHaveBeenCalledTimes(1);
    expect(actions.saveStatus).toHaveBeenCalledWith("user-1", "at_uni");
  });

  test("leaving saves not at uni for the signed-in user", async () => {
    const actions = makeFakeActions("user-1");
    expect(await applyGeofenceEvent("exit", OUTER_CIRCLE_ID, actions)).toBe("saved");
    expect(actions.saveStatus).toHaveBeenCalledTimes(1);
    expect(actions.saveStatus).toHaveBeenCalledWith("user-1", "not_at_uni");
  });

  test("an event that changes nothing doesn't touch the session or the server", async () => {
    const actions = makeFakeActions("user-1");
    expect(await applyGeofenceEvent("exit", INNER_CIRCLE_ID, actions)).toBe("no-change");
    expect(actions.getSignedInUserId).not.toHaveBeenCalled();
    expect(actions.saveStatus).not.toHaveBeenCalled();
  });

  test("when no one is signed in, nothing is saved", async () => {
    const actions = makeFakeActions(null);
    expect(await applyGeofenceEvent("enter", INNER_CIRCLE_ID, actions)).toBe("signed-out");
    expect(actions.saveStatus).not.toHaveBeenCalled();
  });

  test("a failed save reaches the caller", async () => {
    const actions = makeFakeActions("user-1");
    actions.saveStatus.mockRejectedValue(new Error("no signal"));
    await expect(applyGeofenceEvent("enter", INNER_CIRCLE_ID, actions)).rejects.toThrow("no signal");
  });
});
