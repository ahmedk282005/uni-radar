#!/usr/bin/env node
// Version numbers for Campus Radar (docs/DECISIONS.md, #112): MAJOR.MINOR.PATCH, one number per
// release, shared by the Android app, the iPhone app and over-the-air (OTA) updates.
//
//   PATCH  1.1.0 → 1.1.1   an OTA update, or any build on the same runtime (no native change)
//   MINOR  1.1.3 → 1.2.0   a new runtime: a new APK / iPhone build that has to be installed
//   MAJOR  1.4.2 → 2.0.0   only when the owner decides (a big step, such as leaving the beta)
//
// So the middle number says which installed app an update fits: every 1.2.x update reaches every
// 1.2.x install, and nothing else.
//
// `version` in app.json holds the number of the newest release (or of the one about to go out).
// Every release gets a git tag vX.Y.Z on the commit it was made from. The tag is also the lock:
// GitHub refuses a second tag with the same name, so two threads publishing at the same time
// can't both claim 1.1.1. Merging a new number to master claims it: the "Tag release" workflow
// (.github/workflows/tag-release.yml) runs `tag-bump` and tags that commit, because cloud
// sessions can't create tags (their GitHub proxy refuses). By hand, `tag` does the same on the Mac.
// Build or publish from exactly the tag: anything merged after it is in the next number.
//
//   node scripts/version.js                 app.json's number and the newest release
//   node scripts/version.js bump patch      next number for an OTA update, written to app.json
//   node scripts/version.js bump minor      next number for a native build, written to app.json
//   node scripts/version.js bump major      next big number (owner's decision), written to app.json
//   node scripts/version.js tag [commit]    claims vX.Y.Z on GitHub for a commit on master
//                                           (default HEAD; the number is read from that commit)
//   node scripts/version.js tag-bump <before>   the workflow's step: tags HEAD if this push
//                                           changed the number (compared with <before>)
//
// Changing `version` never changes the runtime fingerprint, so installed apps keep receiving
// updates (@expo/fingerprint skips version, versionCode and buildNumber).
/* global __dirname -- a Node script; ESLint's no-undef doesn't know Node's globals here. */
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const APP_JSON = path.join(__dirname, "..", "app.json");

/** "1.2.3" → { major: 1, minor: 2, patch: 3 }, or null for anything else (no "v", no "-beta"). */
function parseVersion(text) {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(String(text).trim());
  if (!match) {
    return null;
  }
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

function formatVersion(v) {
  return `${v.major}.${v.minor}.${v.patch}`;
}

/** Negative if a is older than b, 0 if equal, positive if newer. */
function compareVersions(a, b) {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch;
}

/**
 * The version a release tag stands for: "v1.2.3", or the older APK-only form
 * "android-v1.0.0-20261205-0119" (used until Dec 8, 2026). Other tags don't count.
 */
function versionFromTag(name) {
  const match = /^(?:v|android-v)(\d+\.\d+\.\d+)(?:-\d{8}-\d{4})?$/.exec(name);
  return match ? parseVersion(match[1]) : null;
}

/** The newest version among the tags, or null when nothing was released yet. */
function newestRelease(tags) {
  let newest = null;
  for (const tag of tags) {
    const version = versionFromTag(tag.name);
    if (version && (!newest || compareVersions(version, newest) > 0)) {
      newest = version;
    }
  }
  return newest;
}

function increment(v, kind) {
  switch (kind) {
    case "major":
      return { major: v.major + 1, minor: 0, patch: 0 };
    case "minor":
      return { major: v.major, minor: v.minor + 1, patch: 0 };
    case "patch":
      return { major: v.major, minor: v.minor, patch: v.patch + 1 };
    default:
      throw new Error(`Unknown kind "${kind}": use patch, minor or major.`);
  }
}

/**
 * The number the next release of this kind gets. It counts up from the newest *released* number,
 * so a number another thread has already used is skipped. If app.json already holds a number that
 * isn't released yet and is at least that high, it's kept: bumping twice before releasing must
 * not skip a number.
 */
function nextVersion(current, newest, kind) {
  if (!newest) {
    return increment(current, kind);
  }
  const target = increment(newest, kind);
  return compareVersions(current, target) >= 0 ? current : target;
}

/**
 * Whether `version` may be tagged on `commit`, given the tags already on GitHub.
 * Returns { ok: true, create: boolean } or { ok: false, reason }.
 */
function planTag(version, commit, tags) {
  const name = `v${formatVersion(version)}`;
  const same = tags.find((tag) => tag.name === name);
  if (same) {
    // Same code, other platform or channel (preview APK, production APK, iPhone build): fine.
    if (same.commit === commit) {
      return { ok: true, create: false };
    }
    return {
      ok: false,
      reason:
        `${name} already belongs to commit ${same.commit.slice(0, 7)}, not this one. To release ` +
        `that code, use the tag (git checkout ${name}). For newer code: on fresh master run ` +
        "`node scripts/version.js bump patch` (or minor), merge, tag again.",
    };
  }
  // Old APK tags (android-v1.0.0-<date>) point at whatever master was at release time, not at
  // the build's commit, so all we can tell is that the number is used.
  const legacy = tags.find((tag) => {
    const tagged = versionFromTag(tag.name);
    return tag.name.startsWith("android-") && tagged !== null && compareVersions(tagged, version) === 0;
  });
  if (legacy) {
    return { ok: false, reason: `${formatVersion(version)} was already released (${legacy.name}). Bump first.` };
  }
  const newest = newestRelease(tags);
  if (newest && compareVersions(version, newest) <= 0) {
    return {
      ok: false,
      reason:
        `${formatVersion(version)} isn't newer than the newest release ${formatVersion(newest)}. ` +
        "Run `node scripts/version.js bump patch` (or minor) on fresh master first.",
    };
  }
  return { ok: true, create: true };
}

// ---------------------------------------------------------------------------------------------
// Command line. Everything below talks to git, GitHub (gh) or app.json; the rules above are pure
// and unit-tested (scripts/version.test.js).

function run(command, args) {
  return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function versionOf(appJsonText, where) {
  const version = parseVersion(JSON.parse(appJsonText).expo?.version ?? "");
  if (!version) {
    fail(`"version" in ${where} isn't a plain MAJOR.MINOR.PATCH number.`);
  }
  return version;
}

/** Release tags on GitHub, each with the commit it points at (annotated tags peeled). */
function remoteTags() {
  const byName = new Map();
  for (const line of run("git", ["ls-remote", "--tags", "origin"]).split("\n").filter(Boolean)) {
    const [sha, ref] = line.split("\t");
    const peeled = ref.endsWith("^{}");
    const name = ref.replace(/^refs\/tags\//, "").replace(/\^\{\}$/, "");
    // An annotated tag is listed twice: as the tag object, then as "^{}" with its commit.
    if (peeled || !byName.has(name)) {
      byName.set(name, sha);
    }
  }
  return [...byName].map(([name, commit]) => ({ name, commit }));
}

function show() {
  const current = versionOf(fs.readFileSync(APP_JSON, "utf8"), "app.json");
  const tags = remoteTags();
  const newest = newestRelease(tags);
  const own = tags.find((tag) => {
    const tagged = versionFromTag(tag.name);
    return tagged !== null && compareVersions(tagged, current) === 0;
  });
  console.log(`app.json:        ${formatVersion(current)}${own ? ` (released: ${own.name} = ${own.commit.slice(0, 7)})` : " (not released yet)"}`);
  console.log(`newest release:  ${newest ? formatVersion(newest) : "none"}`);
  if (own) {
    // Merged work that no release contains yet: it needs the next number before it can ship.
    run("git", ["fetch", "--quiet", "origin", "master"]);
    let ahead = 0;
    try {
      ahead = Number(run("git", ["rev-list", "--count", `${own.commit}..FETCH_HEAD`]));
    } catch {
      // The tagged commit isn't in this clone (shallow): skip the count.
    }
    if (ahead > 0) {
      console.log(`master:          ${ahead} commit(s) after ${own.name}, in no release yet`);
    }
    console.log(
      `next:            update ${formatVersion(nextVersion(current, newest, "patch"))} · ` +
        `new build ${formatVersion(nextVersion(current, newest, "minor"))}`,
    );
  } else {
    console.log(
      "next:            tag it: a PR that raises the number is tagged when it merges (Tag release " +
        "workflow); a number already on master is tagged on the Mac: node scripts/version.js tag <commit>",
    );
  }
}

function bump(kind) {
  if (!["patch", "minor", "major"].includes(kind)) {
    fail("Usage: node scripts/version.js bump patch|minor|major");
  }
  const text = fs.readFileSync(APP_JSON, "utf8");
  const current = versionOf(text, "app.json");
  const next = nextVersion(current, newestRelease(remoteTags()), kind);
  if (compareVersions(next, current) === 0) {
    console.log(`app.json already holds ${formatVersion(current)}, which isn't released yet. Nothing to change.`);
    return;
  }
  // Replace only the number, so app.json keeps its formatting and the diff is one line.
  const updated = text.replace(/("version"\s*:\s*")[^"]*(")/, `$1${formatVersion(next)}$2`);
  if (compareVersions(versionOf(updated, "the new app.json"), next) !== 0) {
    fail("Couldn't write the new number into app.json.");
  }
  fs.writeFileSync(APP_JSON, updated);
  console.log(`app.json: ${formatVersion(current)} → ${formatVersion(next)}. Merging it tags the merge commit (Tag release workflow); publish from that tag.`);
}

function tag(commitish = "HEAD") {
  const commit = run("git", ["rev-parse", "--verify", `${commitish}^{commit}`]);
  // Releases come from master only, so a tag never points at code nobody reviewed.
  run("git", ["fetch", "--quiet", "origin", "master"]);
  try {
    run("git", ["merge-base", "--is-ancestor", commit, "FETCH_HEAD"]);
  } catch {
    fail(`Commit ${commit.slice(0, 7)} isn't on master on GitHub. Merge it first.`);
  }
  // The number comes from the tagged commit itself, so the tag can't disagree with the code.
  const version = versionOf(run("git", ["show", `${commit}:app.json`]), `app.json of ${commit.slice(0, 7)}`);
  const name = `v${formatVersion(version)}`;
  const plan = planTag(version, commit, remoteTags());
  if (!plan.ok) {
    fail(plan.reason);
  }
  if (!plan.create) {
    console.log(`${name} already points at ${commit.slice(0, 7)}. Go ahead.`);
    return;
  }
  // An annotated tag (who, when, what). Pushing a tag that already exists on GitHub is refused
  // without --force, so the push is the lock: if someone claimed it a moment ago, this fails.
  run("git", ["tag", "--force", "--annotate", name, commit, "--message", `Campus Radar ${formatVersion(version)}`]);
  try {
    run("git", ["push", "origin", `refs/tags/${name}`]);
  } catch (error) {
    run("git", ["tag", "--delete", name]);
    fail(`GitHub refused ${name} (taken a moment ago, or no permission to push tags: cloud sessions can't, the Mac and the workflow can): ${String(error.stderr ?? error).trim()}`);
  }
  console.log(`Tagged ${name} on ${commit.slice(0, 7)}. Build or publish from exactly this commit.`);
}

// Run by the "Tag release" workflow after every push to master that touches app.json.
function tagBump(before) {
  const now = versionOf(run("git", ["show", "HEAD:app.json"]), "app.json");
  let previous = null;
  try {
    previous = parseVersion(JSON.parse(run("git", ["show", `${before}:app.json`])).expo?.version ?? "");
  } catch {
    // No earlier commit to compare with (first push of the branch): treat the number as new.
  }
  if (previous && compareVersions(previous, now) === 0) {
    console.log(`app.json changed, but the number is still ${formatVersion(now)}: nothing to tag.`);
    return;
  }
  tag("HEAD");
}

if (require.main === module) {
  const [command, argument] = process.argv.slice(2);
  if (!command) {
    show();
  } else if (command === "bump") {
    bump(argument);
  } else if (command === "tag") {
    tag(argument);
  } else if (command === "tag-bump") {
    tagBump(argument);
  } else {
    fail("Usage: node scripts/version.js [bump patch|minor|major | tag [commit] | tag-bump <before>]");
  }
}

module.exports = { parseVersion, formatVersion, compareVersions, versionFromTag, newestRelease, nextVersion, planTag };
