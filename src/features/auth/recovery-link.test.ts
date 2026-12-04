import { isRecoveryUrl, parseRecoveryLink } from "./recovery-link";

const TOKENS = "access_token=abc.def&expires_in=3600&refresh_token=r3fr3sh&token_type=bearer&type=recovery";

describe("isRecoveryUrl", () => {
  it("recognises the app and web reset links", () => {
    expect(isRecoveryUrl(`uniradar://reset-password#${TOKENS}`)).toBe(true);
    expect(isRecoveryUrl(`https://example.github.io/uni-radar/app/reset-password#${TOKENS}`)).toBe(true);
    expect(isRecoveryUrl("http://localhost:8081/reset-password")).toBe(true);
  });

  it("ignores other links, even with the words in the parameters", () => {
    expect(isRecoveryUrl("uniradar://")).toBe(false);
    expect(isRecoveryUrl("https://example.github.io/uni-radar/app/settings")).toBe(false);
    expect(isRecoveryUrl("https://example.com/app?next=/reset-password")).toBe(false);
    expect(isRecoveryUrl("https://example.com/my-reset-password")).toBe(false);
  });
});

describe("parseRecoveryLink", () => {
  it("reads the tokens from the fragment", () => {
    expect(parseRecoveryLink(`uniradar://reset-password#${TOKENS}`)).toEqual({
      kind: "tokens",
      accessToken: "abc.def",
      refreshToken: "r3fr3sh",
    });
  });

  it("is null for links that aren't reset links", () => {
    expect(parseRecoveryLink("uniradar://")).toBeNull();
    expect(parseRecoveryLink(`https://example.com/app/#${TOKENS}`)).toBeNull();
  });

  it("explains an expired or used link", () => {
    const url =
      "uniradar://reset-password#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired";
    expect(parseRecoveryLink(url)).toEqual({ kind: "problem", message: expect.stringContaining("expired") });
  });

  it("finds errors in the query too", () => {
    const url = "https://example.com/app/reset-password?error=server_error&error_description=x";
    expect(parseRecoveryLink(url)).toMatchObject({ kind: "problem" });
  });

  it("refuses tokens that aren't for a password reset", () => {
    expect(parseRecoveryLink("uniradar://reset-password#access_token=a&refresh_token=b&type=magiclink")).toMatchObject({
      kind: "problem",
    });
  });

  it("treats the bare path as a broken link", () => {
    expect(parseRecoveryLink("uniradar://reset-password")).toMatchObject({ kind: "problem" });
  });
});
