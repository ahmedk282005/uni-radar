import { isPasswordLeaked, isSuffixListed } from "./pwned-password";

// SHA-1("password") = 5BAA6 1E4C9B93F3F0682250B6CF8331B7EE68FD8
const LEAKED_SUFFIX = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";

describe("isSuffixListed", () => {
  it("finds a listed hash, case-insensitively and with Windows line endings", () => {
    const body = `0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n${LEAKED_SUFFIX.toLowerCase()}:52256179\r\n`;
    expect(isSuffixListed(body, LEAKED_SUFFIX)).toBe(true);
  });

  it("ignores missing hashes and padding entries", () => {
    expect(isSuffixListed("0018A45C4D1DEF81644B54AB7F969B88D65:1", LEAKED_SUFFIX)).toBe(false);
    expect(isSuffixListed(`${LEAKED_SUFFIX}:0`, LEAKED_SUFFIX)).toBe(false);
  });
});

describe("isPasswordLeaked", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("sends only the first 5 hash characters", async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, text: async () => `${LEAKED_SUFFIX}:3` });
    globalThis.fetch = fetchMock;
    await expect(isPasswordLeaked("password")).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("https://api.pwnedpasswords.com/range/5BAA6");
  });

  it("lets the password through when the service can't be reached", async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error("offline"));
    await expect(isPasswordLeaked("password")).resolves.toBe(false);
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, text: async () => "" });
    await expect(isPasswordLeaked("password")).resolves.toBe(false);
  });
});
