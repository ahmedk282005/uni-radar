import { encodeStoredToken, isExpoPushToken, notificationsState, tokenForUser } from "./push-token";

describe("isExpoPushToken", () => {
  it("accepts Expo tokens", () => {
    expect(isExpoPushToken("ExponentPushToken[AbC-123_x]")).toBe(true);
    expect(isExpoPushToken("ExpoPushToken[abc]")).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isExpoPushToken("")).toBe(false);
    expect(isExpoPushToken("ExponentPushToken[]")).toBe(false);
    expect(isExpoPushToken("fcm-device-token")).toBe(false);
    expect(isExpoPushToken("ExponentPushToken[a b]")).toBe(false);
    expect(isExpoPushToken(`ExponentPushToken[${"a".repeat(200)}]`)).toBe(false);
  });
});

describe("tokenForUser", () => {
  const token = "ExponentPushToken[abc]";

  it("returns the token stored by the same person", () => {
    expect(tokenForUser(encodeStoredToken("user-1", token), "user-1")).toBe(token);
  });

  it("ignores a token another account stored on this phone", () => {
    expect(tokenForUser(encodeStoredToken("user-1", token), "user-2")).toBeNull();
  });

  it("handles nothing stored or garbage", () => {
    expect(tokenForUser(null, "user-1")).toBeNull();
    expect(tokenForUser("user-1:garbage", "user-1")).toBeNull();
  });
});

describe("notificationsState", () => {
  it("is off without a token", () => {
    expect(notificationsState(false, true)).toBe("off");
    expect(notificationsState(false, false)).toBe("off");
  });

  it("is on with a token and permission, blocked without permission", () => {
    expect(notificationsState(true, true)).toBe("on");
    expect(notificationsState(true, false)).toBe("blocked");
  });
});
