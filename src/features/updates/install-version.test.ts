import { isNewerInstall, latestFor } from "./install-version";

describe("isNewerInstall", () => {
  it("asks for an install when the minor number is newer", () => {
    expect(isNewerInstall("1.1.31", "1.2.0")).toBe(true);
    expect(isNewerInstall("1.0.0", "1.1.0")).toBe(true);
  });

  it("asks for an install when the major number is newer", () => {
    expect(isNewerInstall("1.9.4", "2.0.0")).toBe(true);
  });

  it("stays quiet for updates on the same install", () => {
    expect(isNewerInstall("1.1.0", "1.1.0")).toBe(false);
    expect(isNewerInstall("1.1.31", "1.1.0")).toBe(false);
    expect(isNewerInstall("1.1.0", "1.1.5")).toBe(false);
  });

  it("never sends a newer test build back to an older one", () => {
    expect(isNewerInstall("1.2.0", "1.1.0")).toBe(false);
    expect(isNewerInstall("2.0.0", "1.9.0")).toBe(false);
  });

  it("stays quiet when a number can't be read", () => {
    expect(isNewerInstall("?", "1.2.0")).toBe(false);
    expect(isNewerInstall("1.1.0", "soon")).toBe(false);
  });
});

describe("latestFor", () => {
  const json = { android: { version: "1.2.0" }, ios: { version: "1.1.0" } };

  it("reads each phone's own entry", () => {
    expect(latestFor(json, "android")).toBe("1.2.0");
    expect(latestFor(json, "ios")).toBe("1.1.0");
  });

  it("returns null for anything not in the expected shape", () => {
    expect(latestFor(null, "android")).toBeNull();
    expect(latestFor("1.2.0", "android")).toBeNull();
    expect(latestFor({ android: "1.2.0" }, "android")).toBeNull();
    expect(latestFor({ android: { version: 12 } }, "android")).toBeNull();
    expect(latestFor({ android: { version: "next" } }, "android")).toBeNull();
    expect(latestFor({ ios: { version: "1.2.0" } }, "android")).toBeNull();
  });
});
