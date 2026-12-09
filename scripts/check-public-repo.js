#!/usr/bin/env node
// Checks every file in the repo for things that must never be public (#168). The repo is public
// (CLAUDE.md: "check every push for keys, the Supabase project ref, real invite codes, emails"),
// and CI runs this on every push, so a slip fails the build before anyone merges it.
//
//   node scripts/check-public-repo.js          checks the files git tracks; exit code 1 on a find
//
// What it looks for: the Supabase project address (it contains the project ref), Supabase secret
// and real-looking publishable keys, JWTs (legacy Supabase keys), database URLs with a password,
// private keys, Google API keys outside the Firebase config, and personal email addresses
// (gmail, icloud, tuhh.de, …) outside test files. GitHub's own secret scanning (on for this repo)
// also blocks many provider keys on push; this adds the project-specific rules.
//
// A line that must stay as it is (say, a documented example) can end with the comment
// `leak-check: ignore`. Use it rarely: whoever reviews the PR should see why.
/* global __dirname -- a Node script; ESLint's no-undef doesn't know Node's globals here. */
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");

// Files never checked: generated lock files (full of package authors' emails), binary-ish files.
const SKIPPED_FILES = [/(^|\/)package-lock\.json$/, /\.(png|jpe?g|gif|webp|ico|ttf|otf|woff2?|apk|aab|ipa|zip|bundle)$/i];

// Test files may use made-up addresses on real mail domains (such as a "+test1" Gmail address).
const TEST_FILES = [/\.test\.[jt]sx?$/, /^supabase\/tests\//];

// Personal mail providers: an address there is a real person's (or the project's own mailbox).
const PERSONAL_MAIL =
  /[A-Za-z0-9._%+-]+@(gmail|googlemail|icloud|me|mac|outlook|hotmail|live|yahoo|gmx|web|t-online|posteo|proton|protonmail|tuhh|tu-harburg)\.[a-z.]{2,}/i;

const RULES = [
  {
    name: "Supabase project address (contains the project ref)",
    pattern: /\b[a-z]{20}\.supabase\.(co|in)\b/,
  },
  { name: "Supabase secret key", pattern: /\bsb_secret_[A-Za-z0-9_-]{8,}/ },
  {
    // The publishable key is public in the app, but it belongs in .env (CLAUDE.md), and a key in
    // the repo also names the project. Placeholders like sb_publishable_xxxx… are fine.
    name: "Supabase publishable key (keep it in .env)",
    pattern: /\bsb_publishable_(?!x+\b)[A-Za-z0-9_-]{16,}/,
  },
  { name: "JWT (legacy Supabase anon/service_role key or a login token)", pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\./ },
  {
    // The local stack's postgres:postgres@127.0.0.1 is fine; anything else with a password isn't.
    name: "Database URL with a password",
    pattern: /\bpostgres(?:ql)?:\/\/[^\s:/@]+:(?!postgres@(?:127\.0\.0\.1|localhost))[^\s@/]+@/,
  },
  { name: "Private key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  {
    // google-services.json holds a Google API key on purpose (public identifiers, see DECISIONS.md).
    name: "Google API key outside the Firebase config",
    pattern: /\bAIza[0-9A-Za-z_-]{35}\b/,
    allowedIn: [/^google-services\.json$/, /(^|\/)GoogleService-Info\.plist$/],
  },
  { name: "Personal email address", pattern: PERSONAL_MAIL, allowedIn: TEST_FILES },
];

const IGNORE_MARKER = "leak-check: ignore";

/** Every rule broken in one file: [{ line, rule }]. `file` is relative to the repo, with "/". */
function findLeaks(file, text) {
  if (SKIPPED_FILES.some((skip) => skip.test(file))) {
    return [];
  }
  const found = [];
  text.split("\n").forEach((content, index) => {
    if (content.includes(IGNORE_MARKER)) {
      return;
    }
    for (const rule of RULES) {
      if (rule.allowedIn?.some((allowed) => allowed.test(file))) {
        continue;
      }
      if (rule.pattern.test(content)) {
        found.push({ line: index + 1, rule: rule.name });
      }
    }
  });
  return found;
}

function trackedFiles() {
  return execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8" })
    .split("\0")
    .filter((file) => file !== "");
}

function main() {
  let count = 0;
  for (const file of trackedFiles()) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      continue;
    }
    const text = fs.readFileSync(full, "utf8");
    if (text.includes("\0")) {
      continue; // binary
    }
    for (const leak of findLeaks(file, text)) {
      // Never print the match itself: CI logs of a public repo are public too.
      console.error(`${file}:${leak.line}: ${leak.rule}`);
      count += 1;
    }
  }
  if (count > 0) {
    console.error(
      `\n${count} line(s) must not be in the public repo. Remove them (and rotate the key if it was a ` +
        `real one), or end the line with "${IGNORE_MARKER}" if it's a harmless example.`,
    );
    process.exit(1);
  }
  console.log("No keys, project addresses or personal emails found.");
}

if (require.main === module) {
  main();
}

module.exports = { findLeaks };
