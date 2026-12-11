import { isRecoveryUrl, parseConfirmationLink, parseRecoveryLink } from "./recovery-link";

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

describe("PKCE links (#291)", () => {
  const CODE = "5f0e2f8a-3c1d-4b7e-9a6f-0c2d4e6f8a1b";

  it("reads the one-time code from the query", () => {
    expect(parseRecoveryLink(`uniradar://reset-password?code=${CODE}`)).toEqual({ kind: "code", code: CODE });
    expect(parseConfirmationLink(`uniradar://confirm-email?code=${CODE}`)).toEqual({ kind: "code", code: CODE });
  });

  it("reads it through the old web address too (the /app page passes it on)", () => {
    expect(parseRecoveryLink(`https://example.github.io/uni-radar/app/reset-password?code=${CODE}`)).toEqual({
      kind: "code",
      code: CODE,
    });
  });

  it("refuses a code that Supabase can't have made", () => {
    expect(parseRecoveryLink("uniradar://reset-password?code=")).toMatchObject({ kind: "problem" });
    expect(parseRecoveryLink("uniradar://reset-password?code=abc")).toMatchObject({ kind: "problem" });
    expect(parseRecoveryLink(`uniradar://reset-password?code=${CODE}%3Cscript%3E`)).toMatchObject({ kind: "problem" });
  });

  it("prefers Supabase's error over a code", () => {
    expect(parseRecoveryLink(`uniradar://reset-password?code=${CODE}&error=access_denied&error_code=otp_expired`)).toEqual({
      kind: "problem",
      message: expect.stringContaining("expired"),
    });
  });
});

describe("parseConfirmationLink", () => {
  const SIGNUP = "access_token=abc.def&expires_in=3600&refresh_token=r3fr3sh&token_type=bearer&type=signup";

  it("reads the tokens from the app and web links", () => {
    const expected = { kind: "tokens", accessToken: "abc.def", refreshToken: "r3fr3sh" };
    expect(parseConfirmationLink(`uniradar://confirm-email#${SIGNUP}`)).toEqual(expected);
    expect(parseConfirmationLink(`https://example.github.io/uni-radar/app/confirm-email#${SIGNUP}`)).toEqual(expected);
  });

  it("ignores reset links and other links", () => {
    expect(parseConfirmationLink(`uniradar://reset-password#${TOKENS}`)).toBeNull();
    expect(parseConfirmationLink("uniradar://")).toBeNull();
  });

  it("refuses a recovery token on the confirmation path, and vice versa", () => {
    expect(parseConfirmationLink(`uniradar://confirm-email#${TOKENS}`)).toMatchObject({ kind: "problem" });
    expect(parseRecoveryLink(`uniradar://reset-password#${SIGNUP}`)).toMatchObject({ kind: "problem" });
  });

  it("explains an expired link without mentioning Forgot password", () => {
    const link = parseConfirmationLink("uniradar://confirm-email#error=access_denied&error_code=otp_expired");
    expect(link).toEqual({ kind: "problem", message: expect.stringContaining("sign in") });
    expect(link).not.toEqual({ kind: "problem", message: expect.stringContaining("Forgot") });
  });
});
