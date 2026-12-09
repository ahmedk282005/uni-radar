/* global describe, it, expect -- Jest's globals; ESLint's no-undef only checks plain .js files here. */
const { findLeaks } = require("./check-public-repo");

// Test values are built from pieces so that this file itself never contains a real-looking key.
const REF = "abcdefghijklmnopqrst";
const rules = (file, text) => findLeaks(file, text).map((leak) => leak.rule);

describe("findLeaks", () => {
  it("finds the Supabase project address, which contains the project ref", () => {
    expect(rules("src/lib/supabase.ts", `const url = "https://${REF}.supabase.co";`)).toEqual([
      "Supabase project address (contains the project ref)",
    ]);
    expect(rules("docs/x.md", "postgres host db." + REF + ".supabase.co")).toHaveLength(1);
  });

  it("allows the .env.example placeholders", () => {
    const example = [
      "EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co",
      "EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxxxxxxxxxxxxx",
      "# NEVER the secret key (sb_secret_...) or the database password.",
    ].join("\n");
    expect(findLeaks(".env.example", example)).toEqual([]);
  });

  it("finds Supabase keys and JWTs", () => {
    expect(rules("a.ts", "key = sb_" + "secret_AbCdEf123456")).toEqual(["Supabase secret key"]);
    expect(rules("a.ts", "key = sb_" + "publishable_AbCdEf1234567890xyz")).toEqual([
      "Supabase publishable key (keep it in .env)",
    ]);
    const jwt = ["eyJhbGciOiJIUzI1NiJ9", "eyJyb2xlIjoic2VydmljZV9yb2xlIn0", "c2lnbmF0dXJl"].join(".");
    expect(rules("a.ts", jwt)).toHaveLength(1);
  });

  it("finds database URLs with a password, except the local stack's", () => {
    expect(rules("a.sh", "postgresql://postgres:" + "hunter2hunter2@db.example.net:5432/postgres")).toEqual([
      "Database URL with a password",
    ]);
    expect(findLeaks("a.sh", "postgresql://postgres:postgres@127.0.0.1:54322/postgres")).toEqual([]);
  });

  it("finds private keys", () => {
    expect(rules("key.txt", "-----BEGIN " + "PRIVATE KEY-----")).toEqual(["Private key"]);
  });

  it("allows a Google API key only in the Firebase config", () => {
    const key = "AIza" + "B".repeat(35);
    expect(findLeaks("google-services.json", `"current_key": "${key}"`)).toEqual([]);
    expect(rules("src/a.ts", key)).toEqual(["Google API key outside the Firebase config"]);
  });

  it("finds personal email addresses, but not in tests or on made-up domains", () => {
    expect(rules("docs/a.md", "write to " + "someone@" + "gmail.com")).toEqual(["Personal email address"]);
    expect(rules("README.md", "student@" + "tuhh.de")).toEqual(["Personal email address"]);
    expect(findLeaks("src/features/auth/validation.test.ts", "lena+test1@" + "gmail.com")).toEqual([]);
    expect(findLeaks("supabase/tests/10_friends.test.sql", "a@" + "gmail.com")).toEqual([]);
    expect(findLeaks("scripts/seed.sh", "lena@screenshots.local, admin@email.com, x@example.com")).toEqual([]);
  });

  it("skips lock files and lines marked as harmless", () => {
    expect(findLeaks("package-lock.json", "author i@" + "gmail.com")).toEqual([]);
    expect(findLeaks("docs/a.md", "someone@" + "gmail.com <!-- leak-check: ignore -->")).toEqual([]);
  });

  it("gives the line number", () => {
    expect(findLeaks("a.ts", "ok\nok\nsb_" + "secret_AbCdEf123456")).toEqual([{ line: 3, rule: "Supabase secret key" }]);
  });
});
