// Turns the attack tests' TAP output into a Markdown list for the CI run's summary (#306):
//   node scripts/attack-tests/summary.mjs attacks.tap >> "$GITHUB_STEP_SUMMARY"
// A passing test means the attack was blocked (or, for a "control" line, that the check itself
// can see the data, so it would notice a leak).
import { existsSync, readFileSync } from "node:fs";

const file = process.argv[2] ?? "attacks.tap";
if (!existsSync(file)) {
  console.log("### Attack tests\n\nNo results: the tests didn't run (see the step above).");
  process.exit(0);
}

const sections = [];
let pending = [];
let blocked = 0;
let failed = 0;
for (const line of readFileSync(file, "utf8").split("\n")) {
  // TAP lists a group's tests (indented by four spaces) before the group's own line.
  const test = /^ {4}(not )?ok \d+ - (.+?)(?: # .*)?$/.exec(line);
  const group = /^(not )?ok \d+ - (.+?)(?: # .*)?$/.exec(line);
  if (test) {
    const ok = !test[1];
    if (ok) {
      blocked++;
    } else {
      failed++;
    }
    pending.push(`- ${ok ? "✅" : "❌ **FAILED**"} ${test[2].replace(/\\#/g, "#")}`);
  } else if (group) {
    sections.push("", `**${group[2]}**`, ...pending);
    pending = [];
  }
}

console.log(
  [
    "### Attack tests",
    "",
    "Attacks on a fresh local copy of the backend, through the same public API the app uses.",
    "✅ means the attack was blocked (a \"control\" line checks that the test itself would notice a leak).",
    "",
    `**${blocked} passed, ${failed} failed.**`,
    ...sections,
  ].join("\n"),
);
