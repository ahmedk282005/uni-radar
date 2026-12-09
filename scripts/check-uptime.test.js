/* global describe, it, expect -- Jest's globals; ESLint's no-undef only checks plain .js files here. */
const { checkUptime } = require("./check-uptime");

const SERVER = { SUPABASE_URL: "https://example.supabase.test/", SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" };
const noDelay = async () => {};

// A pretend internet: answers by URL, counting the calls.
function fakeFetch(answers) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push({ url, init });
    const answer = answers(url, init);
    if (answer instanceof Error) {
      throw answer;
    }
    return { status: answer.status, text: async () => answer.body ?? "" };
  };
  return { fetchImpl, calls };
}

const allUp = (url, init) => {
  if (url.includes("github.io")) return { status: 200, body: "<title>Campus Radar – download</title>" };
  if (url.includes("uni-radar.apk")) return { status: 206 };
  if (url.endsWith("/auth/v1/health")) return { status: 200 };
  if (url.endsWith("/rest/v1/rpc/campus_count")) return { status: 401, body: '{"code":"42501"}' };
  if (url.endsWith("/functions/v1/arrival-notify") && init.method === "OPTIONS") return { status: 200 };
  return { status: 404 };
};

describe("checkUptime", () => {
  it("reports every check as up when everything answers", async () => {
    const { fetchImpl } = fakeFetch(allUp);
    const { ok, report } = await checkUptime({ env: SERVER, fetchImpl, delay: noDelay });
    expect(ok).toBe(true);
    expect(report.match(/✅ up/g)).toHaveLength(5);
  });

  it("only checks the download page and the APK without the server secrets", async () => {
    const { fetchImpl, calls } = fakeFetch(allUp);
    const { ok, report } = await checkUptime({ env: {}, fetchImpl, delay: noDelay });
    expect(ok).toBe(true);
    expect(calls).toHaveLength(2);
    expect(report).toContain("Server checks skipped");
  });

  it("sends the publishable key and never puts the server address in the report", async () => {
    const { fetchImpl, calls } = fakeFetch(() => new Error("connect ECONNREFUSED example.supabase.test"));
    const { ok, report } = await checkUptime({ env: SERVER, fetchImpl, delay: noDelay });
    expect(ok).toBe(false);
    expect(report).not.toContain("example.supabase.test");
    expect(report).toContain("couldn't connect");
    const health = calls.find((call) => call.url.endsWith("/auth/v1/health"));
    expect(health.init.headers.apikey).toBe("sb_publishable_test");
  });

  it("treats the database's 'permission denied' as up, and anything else as down", async () => {
    const down = (url, init) =>
      url.endsWith("/rpc/campus_count") ? { status: 503, body: "upstream connect error" } : allUp(url, init);
    const { report } = await checkUptime({ env: SERVER, fetchImpl: fakeFetch(down).fetchImpl, delay: noDelay });
    expect(report).toContain("| Database | ❌ answered 503 |");

    const open = (url, init) => (url.endsWith("/rpc/campus_count") ? { status: 200, body: "[]" } : allUp(url, init));
    const result = await checkUptime({ env: SERVER, fetchImpl: fakeFetch(open).fetchImpl, delay: noDelay });
    expect(result.report).toContain("signed-out visitors can call campus_count");
  });

  it("tries a failing check three times before calling it down", async () => {
    let pageCalls = 0;
    const flaky = (url, init) => {
      if (url.includes("github.io")) {
        pageCalls += 1;
        return pageCalls < 3 ? { status: 502 } : allUp(url, init);
      }
      return allUp(url, init);
    };
    const { ok } = await checkUptime({ env: {}, fetchImpl: fakeFetch(flaky).fetchImpl, delay: noDelay });
    expect(ok).toBe(true);
    expect(pageCalls).toBe(3);
  });

  it("notices a download page that loads but isn't ours", async () => {
    const wrong = (url, init) => (url.includes("github.io") ? { status: 200, body: "404 There isn't a GitHub Pages site here." } : allUp(url, init));
    const { ok, report } = await checkUptime({ env: {}, fetchImpl: fakeFetch(wrong).fetchImpl, delay: noDelay });
    expect(ok).toBe(false);
    expect(report).toContain("page loads but looks wrong");
  });
});
