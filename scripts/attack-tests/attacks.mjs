// Attack tests (#306): we attack our own backend the way a stranger would, through the same public
// API the app uses, and every attack must fail. They run in CI against a fresh local copy of the
// backend (Postgres, sign-in, Data API, Realtime, Storage, Mailpit) on every change, next to the database
// tests in supabase/tests, which check the same rules from inside the database.
//
//   npx supabase start            (local backend, in Docker)
//   node --test scripts/attack-tests/attacks.mjs
//
// The attacker ("Mallory") has what anyone can get: the app's public key (it's inside every APK)
// and her own account. The victim ("Alice") is at uni, has a note, a group with a friend ("Bob")
// and a plan. Her name, note, email and user id are "canaries": unique strings that must never
// show up in anything Mallory gets back. Bob, a real group member, is the control: he must see
// what Mallory can't, which proves the tests would notice a leak.
//
// Reads API_URL, PUBLISHABLE_KEY and MAILPIT_URL (from `npx supabase status -o env`).
// Only for the local stack: it creates accounts and changes data.
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before, describe, test } from "node:test";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

const API_URL = process.env.API_URL ?? "";
const PUBLISHABLE_KEY = process.env.PUBLISHABLE_KEY ?? "";
const MAILPIT_URL = process.env.MAILPIT_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(API_URL)) {
  throw new Error("Attack tests only run against the local stack (API_URL=http://127.0.0.1:54321).");
}

const RUN = randomBytes(4).toString("hex");
const PASSWORD = `attack test password ${RUN}`;

// A client with its own in-memory storage, like a separate phone.
function phone() {
  const store = new Map();
  return createClient(API_URL, PUBLISHABLE_KEY, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k) },
    },
  });
}

async function account(name) {
  const client = phone();
  const email = `${name.toLowerCase()}-${RUN}@attack.test`;
  const { data, error } = await client.auth.signUp({
    email,
    password: PASSWORD,
    options: { data: { display_name: `${name} ${RUN}` } },
  });
  if (error || !data.session) {
    throw new Error(`Couldn't create ${name}: ${error?.message ?? "no session (turn email confirmations off locally)"}`);
  }
  return { client, id: data.user.id, email, name: `${name} ${RUN}`, token: data.session.access_token };
}

function must(result, what) {
  if (result.error) {
    throw new Error(`${what}: ${result.error.message}`);
  }
  return result.data;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let alice, bob, mallory, aliceGroup, alicePlan, canaries;

before(async () => {
  [alice, bob, mallory] = await Promise.all([account("Alice"), account("Bob"), account("Mallory")]);
  const note = `canary-note-${RUN}`;
  must(await alice.client.from("presence").update({ status: "at_uni", note }).eq("user_id", alice.id), "Alice at uni");
  aliceGroup = must(await alice.client.rpc("create_group", { group_name: `Canary group ${RUN}` }), "Alice's group");
  must(await bob.client.rpc("join_group", { code: aliceGroup.invite_code }), "Bob joins");
  alicePlan = must(
    await alice.client.rpc("create_plan", {
      target_group_id: aliceGroup.id,
      plan_title: `Canary plan ${RUN}`,
      plan_starts_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    }),
    "Alice's plan",
  );
  const friendCode = must(await alice.client.rpc("my_friend_code"), "Alice's friend code");
  canaries = [alice.id, alice.email, alice.name, note, aliceGroup.invite_code, `Canary group ${RUN}`, `Canary plan ${RUN}`, friendCode];
});

after(async () => {
  await Promise.all([alice, bob, mallory].filter(Boolean).map((p) => p.client.removeAllChannels()));
});

function assertNoCanary(what, value) {
  const text = JSON.stringify(value ?? null);
  for (const canary of canaries) {
    assert.ok(!text.includes(String(canary)), `${what} leaked "${canary}": ${text.slice(0, 300)}`);
  }
}

// The API description a signed-in attacker gets: every table and function she could try.
async function apiDescription(token) {
  const response = await fetch(`${API_URL}/rest/v1/`, {
    headers: { apikey: PUBLISHABLE_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  return response.json();
}

describe("a signed-out visitor with only the app's public key", () => {
  const visitor = createClient(API_URL, PUBLISHABLE_KEY, { auth: { persistSession: false } });

  test("sees an API with no tables and no functions in it", async () => {
    const description = await apiDescription(null);
    assert.deepEqual(Object.keys(description.paths), ["/"]);
  });

  test("can't read any table", async () => {
    const tables = Object.keys((await apiDescription(mallory.token)).paths).filter((p) => p !== "/" && !p.startsWith("/rpc/"));
    assert.ok(tables.length >= 5, "the signed-in description should list the app's tables");
    for (const path of tables) {
      const { data, error } = await visitor.from(path.slice(1)).select("*");
      assert.ok(error && (data === null || data.length === 0), `signed out, ${path} answered ${JSON.stringify(data)}`);
    }
  });

  test("can't call any database function", async () => {
    const functions = Object.keys((await apiDescription(mallory.token)).paths).filter((p) => p.startsWith("/rpc/"));
    assert.ok(functions.length >= 20);
    for (const path of functions) {
      const { error } = await visitor.rpc(path.slice("/rpc/".length), {});
      assert.ok(error, `signed out, ${path} worked`);
    }
  });

  test("can't reach the private schema", async () => {
    const { error } = await visitor.schema("private").from("friendships").select("*");
    assert.ok(error);
  });
});

describe("a signed-in stranger (Mallory) going after Alice", () => {
  test("reads every table and finds nothing of Alice", async () => {
    const tables = Object.keys((await apiDescription(mallory.token)).paths).filter((p) => p !== "/" && !p.startsWith("/rpc/"));
    for (const path of tables) {
      const { data, error } = await mallory.client.from(path.slice(1)).select("*");
      assert.equal(error, null, `${path}: ${error?.message}`);
      assertNoCanary(path, data);
    }
  });

  test("control: Bob, in Alice's group, does see her (so the check above would notice a leak)", async () => {
    const { data } = await bob.client.from("presence").select("*").eq("user_id", alice.id);
    assert.equal(data.length, 1);
    assert.equal(data[0].status, "at_uni");
  });

  test("calls every database function with Alice's ids and learns nothing", async () => {
    const description = await apiDescription(mallory.token);
    // Deleting her own account would end the attack early; it's covered by the database tests.
    const skip = new Set(["delete_my_account"]);
    const sample = {
      uuid: alice.id,
      int64: aliceGroup.id,
      integer: 1,
      boolean: true,
      text: "x",
      "text[]": ["x"],
      "timestamp with time zone": new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      jsonb: {},
    };
    let tried = 0;
    for (const [path, ops] of Object.entries(description.paths)) {
      if (!path.startsWith("/rpc/")) {
        continue;
      }
      const name = path.slice("/rpc/".length);
      if (skip.has(name)) {
        continue;
      }
      const props = ops.post?.parameters?.find((p) => p.in === "body")?.schema?.properties ?? {};
      const variants = [{}];
      // Every id-like argument gets both Alice's group and her plan, every uuid Alice herself.
      if (Object.values(props).some((p) => p.format === "int64")) {
        variants.pop();
        variants.push({ int64: aliceGroup.id }, { int64: alicePlan });
      }
      for (const variant of variants) {
        const args = Object.fromEntries(
          Object.entries(props).map(([arg, p]) => [arg, variant[p.format] ?? sample[p.format] ?? "x"]),
        );
        const { data } = await mallory.client.rpc(name, args);
        assertNoCanary(`${name}(${JSON.stringify(args)})`, data);
        tried++;
      }
    }
    assert.ok(tried >= 40, `only ${tried} calls`);
  });

  test("Alice's data is unchanged after all of that", async () => {
    const group = must(await alice.client.from("groups").select("*").eq("id", aliceGroup.id).single(), "group");
    assert.equal(group.name, `Canary group ${RUN}`);
    assert.equal(group.invite_code, aliceGroup.invite_code, "Mallory renewed the invite code");
    const members = must(await alice.client.from("group_members").select("user_id").eq("group_id", aliceGroup.id), "members");
    assert.deepEqual(members.map((m) => m.user_id).sort(), [alice.id, bob.id].sort(), "Mallory got into the group");
    const plans = must(await alice.client.from("plans").select("id").eq("id", alicePlan), "plan");
    assert.equal(plans.length, 1, "Mallory deleted the plan");
    const answers = must(await alice.client.from("plan_answers").select("user_id").eq("plan_id", alicePlan), "answers");
    assert.deepEqual(answers.map((a) => a.user_id), [alice.id], "Mallory answered Alice's plan");
    const follows = must(await alice.client.from("arrival_alerts").select("*"), "arrival alerts");
    assert.deepEqual(follows, [], "Mallory follows Alice's arrivals");
  });

  test("can't change Alice's status or name directly", async () => {
    const presence = await mallory.client.from("presence").update({ status: "not_at_uni" }).eq("user_id", alice.id).select();
    assert.deepEqual(presence.data ?? [], []);
    const profile = await mallory.client.from("profiles").update({ display_name: "hacked" }).eq("id", alice.id).select();
    assert.deepEqual(profile.data ?? [], []);
    const check = must(await bob.client.from("presence").select("status").eq("user_id", alice.id).single(), "check");
    assert.equal(check.status, "at_uni");
  });

  test("can't write columns the app never writes, even on her own row", async () => {
    for (const [table, key, values] of [
      ["presence", "user_id", { updated_at: "2000-01-01T00:00:00Z" }],
      ["presence", "user_id", { user_id: alice.id }],
      ["profiles", "id", { id: alice.id }],
      ["profiles", "id", { avatar_url: "https://example.com/tracker.png" }],
      ["presence", "user_id", { free_until: "2099-01-01T00:00:00Z" }],
    ]) {
      const { error } = await mallory.client.from(table).update(values).eq(key, mallory.id);
      assert.ok(error, `${table} ${JSON.stringify(values)} was accepted`);
    }
  });

  test("can't insert or delete rows directly", async () => {
    assert.ok((await mallory.client.from("group_members").insert({ group_id: aliceGroup.id, user_id: mallory.id })).error);
    assert.ok((await mallory.client.from("plans").insert({ group_id: aliceGroup.id, created_by: mallory.id, title: "x", starts_at: new Date().toISOString() })).error);
    await mallory.client.from("plans").delete().eq("id", alicePlan);
    assert.equal(must(await bob.client.from("plans").select("id").eq("id", alicePlan), "plan").length, 1);
  });

  test("can't call the server-only functions", async () => {
    const serverOnly = [
      ["claim_ping", { sender: alice.id, recipient: bob.id }],
      ["claim_plan_notification", { target_plan_id: alicePlan, caller: alice.id }],
      ["claim_friend_request_notification", { sender: alice.id, recipient: bob.id }],
      ["claim_arrival_notifications", {}],
      ["claim_report_email", { report: 1, caller: alice.id }],
      ["set_status_with_token", { token: "0".repeat(64), new_status: "not_at_uni" }],
      ["push_tokens_for", { user_ids: [alice.id] }],
      ["forget_push_tokens", { tokens: ["ExponentPushToken[x]"] }],
      ["note_missed_ping", { recipient: alice.id }],
      ["save_events", { source: "asta", items: [], window_start: new Date().toISOString(), window_end: new Date().toISOString() }],
      ["claim_event_import", { source: "asta" }],
      ["fail_event_import", { source: "asta", reason: "x" }],
    ];
    const listed = Object.keys((await apiDescription(mallory.token)).paths);
    for (const [name, args] of serverOnly) {
      assert.ok(!listed.includes(`/rpc/${name}`), `${name} is listed for signed-in users`);
      const { error } = await mallory.client.rpc(name, args);
      assert.ok(error, `${name} worked for a signed-in user`);
    }
  });

  test("never gets anyone's email: only her own, from Download my data", async () => {
    const data = must(await mallory.client.rpc("export_my_data"), "export");
    const text = JSON.stringify(data);
    assert.ok(text.includes(mallory.email));
    assert.ok(!text.includes(alice.email) && !text.includes(bob.email));
  });

  test("sees Alice in Everyone only as an animal, never with a name or id", async () => {
    const everyone = must(await mallory.client.rpc("everyone_at_uni"), "everyone");
    assert.ok(everyone.length >= 1, "Alice is at uni, so Everyone should count her");
    for (const row of everyone) {
      assert.deepEqual(Object.keys(row), ["avatar"]);
    }
    assertNoCanary("everyone_at_uni", everyone);
  });
});

describe("profile photos in Storage (#321)", () => {
  const bucket = "avatars";
  const path = () => `${alice.id}/photo.jpg`;
  // A real JPEG (with metadata the app would strip; the server can't tell either way).
  const photo = readFileSync(new URL("../../src/features/photos/__fixtures__/progressive.jpg", import.meta.url));
  const jpeg = { contentType: "image/jpeg", upsert: true };
  let dave;

  before(async () => {
    must(await alice.client.storage.from(bucket).upload(path(), photo, jpeg), "Alice's photo");
    // Dave is in Alice's group, but she blocked him.
    dave = await account("Dave");
    must(await dave.client.rpc("join_group", { code: aliceGroup.invite_code }), "Dave joins");
    must(await alice.client.rpc("block_person", { person: dave.id }), "Alice blocks Dave");
  });

  async function downloads(person) {
    const { data, error } = await person.client.storage.from(bucket).download(path());
    return error === null && data !== null && Buffer.from(await data.arrayBuffer()).equals(photo);
  }

  test("control: Bob, in Alice's group, can download her photo", async () => {
    assert.ok(await downloads(bob), "Bob couldn't download Alice's photo");
    const rows = must(await bob.client.rpc("people_photos"), "people_photos");
    assert.ok(rows.some((r) => r.user_id === alice.id), "Bob doesn't learn that Alice has a photo");
  });

  test("Mallory can't download, list, link or find Alice's photo", async () => {
    assert.ok(!(await downloads(mallory)), "Mallory downloaded Alice's photo");
    const signed = await mallory.client.storage.from(bucket).createSignedUrl(path(), 3600);
    assert.ok(signed.error, "Mallory made a link to Alice's photo");
    for (const folder of [alice.id, ""]) {
      const { data } = await mallory.client.storage.from(bucket).list(folder);
      assertNoCanary(`list("${folder}")`, data);
    }
    assertNoCanary("people_photos", must(await mallory.client.rpc("people_photos"), "people_photos"));
    const pub = await fetch(`${API_URL}/storage/v1/object/public/${bucket}/${path()}`);
    assert.notEqual(pub.status, 200, "the photo is public");
  });

  test("Bob may only download: no lasting link, no list of her folder", async () => {
    const signed = await bob.client.storage.from(bucket).createSignedUrl(path(), 60 * 60 * 24 * 365);
    assert.ok(signed.error, "Bob made a link to Alice's photo that would outlast their friendship");
    const { data } = await bob.client.storage.from(bucket).list(alice.id);
    assert.deepEqual(data ?? [], []);
  });

  test("Dave, whom Alice blocked, can't see her photo although they share a group", async () => {
    assert.ok(!(await downloads(dave)), "Dave downloaded Alice's photo");
    assertNoCanary("people_photos for Dave", must(await dave.client.rpc("people_photos"), "people_photos"));
  });

  test("signed out, nobody gets the photo", async () => {
    const visitor = createClient(API_URL, PUBLISHABLE_KEY, { auth: { persistSession: false } });
    const { error } = await visitor.storage.from(bucket).download(path());
    assert.ok(error);
  });

  test("Mallory can't replace, delete or add files in Alice's folder", async () => {
    const fake = Buffer.concat([photo.subarray(0, photo.length - 2), Buffer.from("x"), photo.subarray(-2)]);
    assert.ok((await mallory.client.storage.from(bucket).upload(path(), fake, jpeg)).error, "Mallory replaced Alice's photo");
    assert.ok((await mallory.client.storage.from(bucket).upload(`${alice.id}/other.jpg`, fake, jpeg)).error);
    await mallory.client.storage.from(bucket).remove([path()]);
    await mallory.client.storage.from(bucket).move(path(), `${mallory.id}/photo.jpg`);
    assert.ok(await downloads(bob), "Alice's photo changed or disappeared");
  });

  test("one small JPEG per person: other names, big files and other types are refused", async () => {
    const own = (name) => `${mallory.id}/${name}`;
    assert.ok((await mallory.client.storage.from(bucket).upload(own("second.jpg"), photo, jpeg)).error, "a second file");
    assert.ok((await mallory.client.storage.from(bucket).upload(`${mallory.id}.jpg`, photo, jpeg)).error, "a file outside a folder");
    const big = Buffer.concat([photo.subarray(0, 2), randomBytes(250 * 1024), photo.subarray(-2)]);
    assert.ok((await mallory.client.storage.from(bucket).upload(own("photo.jpg"), big, jpeg)).error, "a 250 KB file");
    for (const contentType of ["image/png", "text/html", "image/svg+xml", "application/octet-stream"]) {
      const { error } = await mallory.client.storage.from(bucket).upload(own("photo.jpg"), photo, { contentType, upsert: true });
      assert.ok(error, `${contentType} was accepted`);
    }
    // Control: her own photo, the right way, works (so the refusals above aren't just a broken bucket).
    must(await mallory.client.storage.from(bucket).upload(own("photo.jpg"), photo, jpeg), "Mallory's own photo");
    must(await mallory.client.storage.from(bucket).remove([own("photo.jpg")]), "Mallory removes her photo");
  });

  test("an account can't be deleted while its photo is stored (the file would stay behind)", async () => {
    const carol = await account("Carol");
    must(await carol.client.storage.from(bucket).upload(`${carol.id}/photo.jpg`, photo, jpeg), "Carol's photo");
    const refused = await carol.client.rpc("delete_my_account");
    assert.equal(refused.error?.code, "UR409");
    must(await carol.client.storage.from(bucket).remove([`${carol.id}/photo.jpg`]), "Carol removes her photo");
    must(await carol.client.rpc("delete_my_account"), "then her account goes");
  });
});

describe("listening in on live updates (Realtime)", () => {
  test("Mallory hears nothing when Alice changes her status; Bob does", async () => {
    const heard = { mallory: [], bob: [] };
    const channels = [];
    for (const [who, person] of [["mallory", mallory], ["bob", bob]]) {
      const channel = person.client
        .channel(`listen-${who}-${RUN}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "presence" }, (p) => heard[who].push(p))
        .on("postgres_changes", { event: "*", schema: "public", table: "plans" }, (p) => heard[who].push(p))
        .on("postgres_changes", { event: "*", schema: "public", table: "plan_answers" }, (p) => heard[who].push(p));
      await new Promise((resolve, reject) => {
        channel.subscribe((status) => (status === "SUBSCRIBED" ? resolve() : status === "CHANNEL_ERROR" ? reject(new Error(status)) : null));
      });
      channels.push(channel);
    }
    // Realtime needs a moment after "subscribed" before database changes reach the channel.
    await wait(3000);
    must(await alice.client.from("presence").update({ note: `canary-note-${RUN}`, building: "K" }).eq("user_id", alice.id), "update");
    must(
      await alice.client.rpc("create_plan", {
        target_group_id: aliceGroup.id,
        plan_title: `Canary plan ${RUN}`,
        plan_starts_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      }),
      "second plan",
    );
    await wait(4000);
    // Control: Bob, in Alice's group, hears her status change and her plan.
    const bobHeardAlice = heard.bob.filter((p) => JSON.stringify(p).includes(alice.id));
    assert.ok(bobHeardAlice.length >= 2, `control failed: Bob heard ${bobHeardAlice.length} changes from Alice`);
    // Mallory may hear her own rows (e.g. her account's first status); never anything of Alice's.
    assertNoCanary("Realtime to Mallory", heard.mallory);
  });
});

describe("forged and stolen logins", () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const claims = () => ({ sub: alice?.id, role: "authenticated", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 });

  async function asToken(token) {
    return fetch(`${API_URL}/rest/v1/presence?select=*`, { headers: { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${token}` } });
  }

  test("an unsigned token claiming to be Alice is refused", async () => {
    const response = await asToken(`${b64({ alg: "none", typ: "JWT" })}.${b64(claims())}.`);
    assert.equal(response.status, 401);
  });

  test("a token signed with a made-up key is refused", async () => {
    const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims())}`;
    const signature = createHmac("sha256", "attacker-guess").update(body).digest("base64url");
    assert.equal((await asToken(`${body}.${signature}`)).status, 401);
  });

  test("Mallory's own token with the role changed to the admin role is refused", async () => {
    const [header, payload, signature] = mallory.token.split(".");
    const changed = { ...JSON.parse(Buffer.from(payload, "base64url").toString()), role: "service_role" };
    assert.equal((await asToken(`${header}.${b64(changed)}.${signature}`)).status, 401);
  });

  test("a stolen password-reset link can't sign anyone in (PKCE, #291)", { skip: !MAILPIT_URL && "no Mailpit" }, async () => {
    must(await alice.client.auth.resetPasswordForEmail(alice.email, { redirectTo: "uniradar://reset-password" }), "reset email");
    let link;
    for (let i = 0; i < 20 && !link; i++) {
      await wait(500);
      const list = await (await fetch(`${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${alice.email}`)}`)).json();
      if (list.messages?.length) {
        const message = await (await fetch(`${MAILPIT_URL}/api/v1/message/${list.messages[0].ID}`)).json();
        link = message.HTML.match(/href="([^"]*\/verify[^"]*)"/)?.[1]?.replace(/&amp;/g, "&");
      }
    }
    assert.ok(link, "no reset email arrived");
    const redirect = (await fetch(link, { redirect: "manual" })).headers.get("location") ?? "";
    assert.ok(!/access_token|refresh_token/.test(redirect), "the link still carries a login");
    const code = new URL(redirect.replace("uniradar://", "https://app.invalid/")).searchParams.get("code");
    assert.ok(code);
    // Mallory has the link (another app caught it, or she saw the email) but not Alice's phone.
    const stolen = await phone().auth.exchangeCodeForSession(code);
    assert.equal(stolen.data.session, null);
    const guess = await fetch(`${API_URL}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_code: code, code_verifier: randomBytes(48).toString("base64url") }),
    });
    assert.notEqual(guess.status, 200, "a guessed secret worked");
    // Control: on Alice's own phone the same link works.
    const own = await alice.client.auth.exchangeCodeForSession(code);
    assert.ok(own.data.session, `Alice's own phone couldn't use her link: ${own.error?.message}`);
  });
});

describe("guessing invite codes", () => {
  test("after 10 wrong codes in an hour, even the right one is refused", async () => {
    const guesser = await account("Guesser");
    for (let i = 0; i < 10; i++) {
      const { data, error } = await guesser.client.rpc("join_group", { code: `ZZZZZ${i}` });
      assert.equal(error, null);
      assert.deepEqual(data, []);
    }
    const { error } = await guesser.client.rpc("join_group", { code: aliceGroup.invite_code });
    assert.ok(error && /Too many/.test(error.message), "the 11th guess wasn't stopped");
    const friendGuess = await guesser.client.rpc("send_friend_request", { code: "ZZZZZZ" });
    assert.ok(friendGuess.error, "friend codes share the same limit");
  });
});
