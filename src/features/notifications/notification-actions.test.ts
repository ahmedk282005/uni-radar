import { LUNCH_PLAN_HREF, notificationTap, planButtonPress } from "./notification-actions";

// What expo-notifications hands the app when a button is pressed (only the fields we read).
function response(actionIdentifier: string, content: Record<string, unknown>) {
  return { actionIdentifier, notification: { request: { identifier: "n-1", content } } };
}

const PLAN_DATA = { kind: "plan", planId: "42" };

describe("planButtonPress", () => {
  it("reads I'm in and Not today", () => {
    expect(planButtonPress(response("plan-in", { data: PLAN_DATA }))).toEqual({
      planId: 42,
      answer: "in",
      notificationId: "n-1",
    });
    expect(planButtonPress(response("plan-out", { data: PLAN_DATA }))?.answer).toBe("out");
  });

  it("reads the data as JSON text, as the background task gets it on Android", () => {
    expect(planButtonPress(response("plan-in", { dataString: JSON.stringify(PLAN_DATA) }))?.planId).toBe(42);
  });

  it("ignores a tap on the notification itself", () => {
    expect(planButtonPress(response("expo.modules.notifications.actions.DEFAULT", { data: PLAN_DATA }))).toBeNull();
  });

  it("ignores a notification that merely arrived (no button)", () => {
    expect(planButtonPress({ notification: null, data: { dataString: "{}" } })).toBeNull();
  });

  it("ignores other kinds and broken data", () => {
    expect(planButtonPress(response("plan-in", { data: { kind: "ping", planId: "42" } }))).toBeNull();
    expect(planButtonPress(response("plan-in", { data: { kind: "plan", planId: "abc" } }))).toBeNull();
    expect(planButtonPress(response("plan-in", { dataString: "not json" }))).toBeNull();
    expect(planButtonPress(null)).toBeNull();
  });
});

describe("notificationTap", () => {
  const TAP = "expo.modules.notifications.actions.DEFAULT";
  const REQUEST_DATA = { kind: "friend-request", from: "00000000-0000-0000-0000-00000000000a" };

  it("opens the Groups tab for a friend request", () => {
    expect(notificationTap(response(TAP, { data: REQUEST_DATA }))).toEqual({ notificationId: "n-1", href: "/groups" });
  });

  it("also reads the data as JSON text", () => {
    expect(notificationTap(response(TAP, { dataString: JSON.stringify(REQUEST_DATA) }))?.href).toBe("/groups");
  });

  it("leaves other notifications alone: the app just opens", () => {
    expect(notificationTap(response(TAP, { data: PLAN_DATA }))).toBeNull();
    expect(notificationTap(response(TAP, { data: { kind: "ping", from: "x" } }))).toBeNull();
    expect(notificationTap(response(TAP, { dataString: "not json" }))).toBeNull();
    expect(notificationTap(null)).toBeNull();
  });

  it("opens a new Mensa plan from the lunch reminder's button, the menu from a tap on it", () => {
    const mensa = { data: { kind: "mensa" } };
    expect(notificationTap(response("lunch-plan", mensa))).toEqual({ notificationId: "n-1", href: LUNCH_PLAN_HREF });
    expect(notificationTap(response(TAP, mensa))).toEqual({ notificationId: "n-1", href: "/campus", campusPart: "mensa" });
    expect(notificationTap(response(TAP, { data: { kind: "happy-hour" } }))).toBeNull();
    expect(notificationTap(response("lunch-plan", { data: PLAN_DATA }))).toBeNull();
  });

  it("needs the notification's id, to handle each tap once", () => {
    const withoutId = { actionIdentifier: TAP, notification: { request: { content: { data: REQUEST_DATA } } } };
    expect(notificationTap(withoutId)).toBeNull();
  });
});
