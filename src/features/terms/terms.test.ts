import { needsTermsSync, needsToAcceptTerms, parseAcceptedTerms, TERMS_VERSION, termsUrl, withAcceptedTerms } from "./terms";

describe("termsUrl", () => {
  it("opens the terms in the app's language", () => {
    expect(termsUrl("en")).toBe("https://ahmedk282005.github.io/uni-radar/terms.html");
    expect(termsUrl("de")).toBe("https://ahmedk282005.github.io/uni-radar/nutzungsbedingungen.html");
  });
});

describe("parseAcceptedTerms", () => {
  it("reads a saved map", () => {
    expect(parseAcceptedTerms('{"a":"2026-12-14"}')).toEqual({ a: "2026-12-14" });
  });

  it("treats missing or broken values as nobody accepted", () => {
    expect(parseAcceptedTerms(null)).toEqual({});
    expect(parseAcceptedTerms("nope")).toEqual({});
    expect(parseAcceptedTerms("[1]")).toEqual({});
    expect(parseAcceptedTerms("5")).toEqual({});
  });

  it("drops entries that aren't a version text", () => {
    expect(parseAcceptedTerms('{"a":1,"b":"x"}')).toEqual({ b: "x" });
  });
});

describe("needsToAcceptTerms", () => {
  it("asks everybody who never accepted", () => {
    expect(needsToAcceptTerms({}, "a")).toBe(true);
  });

  it("stops asking after the current version was accepted, per account", () => {
    const accepted = withAcceptedTerms({}, "a", TERMS_VERSION);
    expect(needsToAcceptTerms(accepted, "a")).toBe(false);
    expect(needsToAcceptTerms(accepted, "b")).toBe(true);
  });

  it("asks again when the terms changed", () => {
    expect(needsToAcceptTerms({ a: "2020-01-01" }, "a")).toBe(true);
  });
});

describe("needsTermsSync", () => {
  it("tells the server about an acceptance it hasn't heard of", () => {
    expect(needsTermsSync({ a: TERMS_VERSION }, {}, "a")).toBe(true);
  });

  it("doesn't repeat once the server knows", () => {
    expect(needsTermsSync({ a: TERMS_VERSION }, { a: TERMS_VERSION }, "a")).toBe(false);
  });

  it("sends nothing for someone who hasn't accepted the current version", () => {
    expect(needsTermsSync({}, {}, "a")).toBe(false);
    expect(needsTermsSync({ a: "2020-01-01" }, {}, "a")).toBe(false);
  });
});
