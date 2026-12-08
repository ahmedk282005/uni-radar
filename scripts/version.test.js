/* global describe, it, expect -- Jest's globals; ESLint's no-undef only checks plain .js files here. */
const {
  parseVersion,
  versionFromTag,
  newestRelease,
  nextVersion,
  planTag,
} = require("./version");

const v = (text) => parseVersion(text);
const fmt = (version) => `${version.major}.${version.minor}.${version.patch}`;

describe("parseVersion", () => {
  it("reads plain MAJOR.MINOR.PATCH numbers", () => {
    expect(v("1.12.0")).toEqual({ major: 1, minor: 12, patch: 0 });
  });

  it("refuses anything else", () => {
    for (const text of ["1.1", "v1.1.0", "1.1.0-beta", "01.1.0", "", "1.1.x"]) {
      expect(parseVersion(text)).toBeNull();
    }
  });
});

describe("versionFromTag", () => {
  it("reads new tags and the old APK tags", () => {
    expect(fmt(versionFromTag("v1.1.1"))).toBe("1.1.1");
    expect(fmt(versionFromTag("android-v1.0.0-20261205-0119"))).toBe("1.0.0");
  });

  it("ignores tags that aren't releases", () => {
    expect(versionFromTag("backup-2026")).toBeNull();
    expect(versionFromTag("v1.1")).toBeNull();
  });
});

describe("newestRelease", () => {
  it("compares numbers, not text (1.10.0 is newer than 1.9.0)", () => {
    const tags = [{ name: "v1.9.0" }, { name: "v1.10.0" }, { name: "android-v1.0.0-20261205-0119" }];
    expect(fmt(newestRelease(tags))).toBe("1.10.0");
  });

  it("is null before the first release", () => {
    expect(newestRelease([{ name: "something-else" }])).toBeNull();
  });
});

describe("nextVersion", () => {
  it("gives an update the next patch number and a native build the next minor one", () => {
    expect(fmt(nextVersion(v("1.1.0"), v("1.1.0"), "patch"))).toBe("1.1.1");
    expect(fmt(nextVersion(v("1.1.3"), v("1.1.3"), "minor"))).toBe("1.2.0");
    expect(fmt(nextVersion(v("1.4.2"), v("1.4.2"), "major"))).toBe("2.0.0");
  });

  it("skips a number another thread already released", () => {
    // app.json still says 1.1.1 in this branch, but 1.1.2 went out meanwhile.
    expect(fmt(nextVersion(v("1.1.1"), v("1.1.2"), "patch"))).toBe("1.1.3");
  });

  it("keeps a number that is already raised but not released (bumping twice skips nothing)", () => {
    expect(fmt(nextVersion(v("1.1.1"), v("1.1.0"), "patch"))).toBe("1.1.1");
    expect(fmt(nextVersion(v("1.2.0"), v("1.1.4"), "patch"))).toBe("1.2.0");
  });

  it("turns a raised patch into a minor when a native build comes first", () => {
    expect(fmt(nextVersion(v("1.1.1"), v("1.1.0"), "minor"))).toBe("1.2.0");
  });

  it("counts from app.json before the first release", () => {
    expect(fmt(nextVersion(v("1.0.0"), null, "patch"))).toBe("1.0.1");
  });
});

describe("planTag", () => {
  const tags = [
    { name: "android-v1.0.0-20261205-0119", commit: "b6164be" },
    { name: "v1.1.0", commit: "aaaa111" },
  ];

  it("creates the tag for a new, higher number", () => {
    expect(planTag(v("1.1.1"), "bbbb222", tags)).toEqual({ ok: true, create: true });
  });

  it("accepts the same number on the same commit (other platform or channel)", () => {
    expect(planTag(v("1.1.0"), "aaaa111", tags)).toEqual({ ok: true, create: false });
  });

  it("refuses a number that belongs to other code", () => {
    const plan = planTag(v("1.1.0"), "cccc333", tags);
    expect(plan.ok).toBe(false);
    expect(plan.reason).toContain("aaaa111");
  });

  it("refuses a number an old APK tag already used", () => {
    expect(planTag(v("1.0.0"), "dddd444", tags).ok).toBe(false);
  });

  it("refuses a number lower than the newest release", () => {
    // Publishing it would replace newer code on the channel.
    const plan = planTag(v("1.0.5"), "eeee555", tags);
    expect(plan.ok).toBe(false);
    expect(plan.reason).toContain("1.1.0");
  });
});
