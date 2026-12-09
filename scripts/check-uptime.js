#!/usr/bin/env node
// Checks from outside that everything friends depend on answers (#171, part of #160): the download
// page, the APK download, and, when the Supabase address and publishable key are given, sign-in,
// the database and the Edge Functions. The "Uptime" workflow runs it every hour and opens an issue
// when something is down, so the maintainer hears about it before friends do.
//
//   node scripts/check-uptime.js
//   SUPABASE_URL=… SUPABASE_PUBLISHABLE_KEY=… node scripts/check-uptime.js
//
// Prints a Markdown table and exits with 1 if a check failed. It never prints the Supabase
// address (it contains the project ref), because the workflow's log is public.
//
// Every check only reads. The database check calls a function that signed-out visitors aren't
// allowed to use, on purpose: the "permission denied" answer (Postgres code 42501) can only come
// from a database that is up, and it touches no data. (Every request also counts as activity, so
// as a side effect it may keep the free Supabase project from being paused after a quiet week.)

const DOWNLOAD_PAGE = "https://ahmedk282005.github.io/uni-radar/";
const APK = "https://github.com/ahmedk282005/uni-radar/releases/latest/download/uni-radar.apk";

const TIMEOUT_MS = 15_000;
const ATTEMPTS = 3; // a single network blip shouldn't open an issue
const RETRY_DELAY_MS = 10_000;

/** One HTTP request; `fetchImpl` is replaced in the unit tests. */
async function request(fetchImpl, url, init = {}) {
  const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const body = await response.text();
  return { status: response.status, body };
}

/** The checks, each a name and a function that resolves to null (fine) or a short problem. */
function buildChecks(env) {
  const checks = [
    {
      name: "Download page",
      run: async (fetchImpl) => {
        const { status, body } = await request(fetchImpl, DOWNLOAD_PAGE);
        if (status !== 200) {
          return `answered ${status}`;
        }
        return body.includes("Campus Radar") ? null : "page loads but looks wrong";
      },
    },
    {
      name: "Android app download",
      run: async (fetchImpl) => {
        // Only the first byte: enough to know the file is there.
        const { status } = await request(fetchImpl, APK, { headers: { Range: "bytes=0-0" } });
        return status === 200 || status === 206 ? null : `answered ${status}`;
      },
    },
  ];

  const url = (env.SUPABASE_URL ?? "").replace(/\/+$/, "");
  const key = env.SUPABASE_PUBLISHABLE_KEY ?? "";
  if (url === "" || key === "") {
    return { checks, skipped: "Server checks skipped: SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY not set." };
  }
  const headers = { apikey: key };
  checks.push(
    {
      name: "Sign-in service",
      run: async (fetchImpl) => {
        const { status } = await request(fetchImpl, `${url}/auth/v1/health`, { headers });
        return status === 200 ? null : `answered ${status}`;
      },
    },
    {
      name: "Database",
      run: async (fetchImpl) => {
        const { status, body } = await request(fetchImpl, `${url}/rest/v1/rpc/campus_count`, {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: "{}",
        });
        // Signed out, so the database itself must refuse (see the comment at the top).
        if ((status === 401 || status === 403) && body.includes("42501")) {
          return null;
        }
        return status === 200 ? "signed-out visitors can call campus_count: check its grants" : `answered ${status}`;
      },
    },
    {
      name: "Edge Functions",
      run: async (fetchImpl) => {
        // The browser-style "may I call you?" question that every function answers without a login.
        const { status } = await request(fetchImpl, `${url}/functions/v1/arrival-notify`, { method: "OPTIONS" });
        return status === 200 ? null : `answered ${status}`;
      },
    },
  );
  return { checks, skipped: null };
}

async function runCheck(check, fetchImpl, delay) {
  let problem = "not checked";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      problem = await check.run(fetchImpl);
    } catch (e) {
      // Network errors can contain the address: keep only the kind of error.
      problem = e instanceof Error && e.name === "TimeoutError" ? "no answer within 15 s" : "couldn't connect";
    }
    if (problem === null) {
      return null;
    }
    if (attempt < ATTEMPTS) {
      await delay(RETRY_DELAY_MS);
    }
  }
  return problem;
}

/** Runs every check; returns the Markdown report and whether everything is up. */
async function checkUptime({ env, fetchImpl = fetch, delay = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const { checks, skipped } = buildChecks(env);
  const results = await Promise.all(checks.map(async (check) => ({ name: check.name, problem: await runCheck(check, fetchImpl, delay) })));
  const lines = ["| Check | Result |", "| --- | --- |"];
  for (const { name, problem } of results) {
    lines.push(`| ${name} | ${problem === null ? "✅ up" : `❌ ${problem}`} |`);
  }
  if (skipped) lines.push("", skipped);
  return { report: lines.join("\n"), ok: results.every((r) => r.problem === null) };
}

if (require.main === module) {
  checkUptime({ env: process.env }).then(({ report, ok }) => {
    console.log(report);
    process.exit(ok ? 0 : 1);
  });
}

module.exports = { checkUptime, DOWNLOAD_PAGE, APK };
