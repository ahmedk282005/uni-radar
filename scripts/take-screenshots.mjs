// README screenshots: phone-sized (390×844 @3x) PNGs of the local web build, taken with headless
// Chrome through its DevTools protocol (Node's built-in WebSocket, no dependencies).
//
//   bash scripts/seed-screenshot-data.sh                      # made-up people, local DB only
//   EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
//   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local key> npx expo start --web --port 8099
//   node scripts/take-screenshots.mjs <outDir> lena@screenshots.local <password from the seed>
//
// CHROME_PATH picks another Chrome/Chromium than the Mac's. The Mensa menu is answered by this
// script (made-up dishes), so the shots never depend on the real OpenMensa or the day of the week.
// Then scale for the README: sips -Z 1300 <png> --out docs/screenshots/<name>.png
import { execSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Buffer } from "node:buffer";

const [outDir, email, password] = process.argv.slice(2);

const SHIFT_HOURS = (11 - new Date().getUTCHours() + 24) % 24; // UTC + this = 11:xx
const ZONE = SHIFT_HOURS === 0 ? "Etc/GMT" : SHIFT_HOURS <= 14 ? `Etc/GMT-${SHIFT_HOURS}` : `Etc/GMT+${24 - SHIFT_HOURS}`;

// Five weekdays from today on (weekends skipped), each with a few made-up dishes.
function fakeMenu() {
  const dishes = [
    ["Counter 1", "Vegetable curry with basmati rice (Vegan)", 3.2, ["Vegan", "Soja"]],
    ["Counter 2", "Spaghetti al pomodoro with basil (Vegetarisch)", 2.9, ["Vegetarisch", "Gluten"]],
    ["Counter 3", "Chicken schnitzel, potato salad", 4.6, ["Schwein", "Ei"]],
    ["Pasta bar", "Pasta of the day", 1.1, ["Vegetarisch"]],
  ];
  const days = [];
  for (let offset = 0, id = 1; days.length < 5; offset++) {
    // Shifted like the phone's clock, so the dates are the phone's days.
    const day = new Date(Date.now() + SHIFT_HOURS * 3600 * 1000 + offset * 24 * 3600 * 1000);
    if ([0, 6].includes(day.getUTCDay())) continue;
    days.push({
      date: day.toISOString().slice(0, 10),
      closed: false,
      meals: dishes.map(([category, name, price, notes]) => ({
        id: id++, name, category, prices: { students: price, employees: price + 1.5, others: price + 3 }, notes,
      })),
    });
  }
  return days;
}
const APP = "http://localhost:8099";
const API = "http://127.0.0.1:54321";
// The local stack's publishable key (never the live project's).
const KEY = JSON.parse(execSync("npx supabase status -o json", { stdio: ["ignore", "pipe", "ignore"] })).PUBLISHABLE_KEY;
const PORT = 9333;
// The local database only (the container the Supabase CLI starts for this project).
const sql = (statement) =>
  execSync("docker exec -i supabase_db_uni-radar psql -q -v ON_ERROR_STOP=1 -U postgres -d postgres", { input: statement });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const chrome = spawn(CHROME, [
  "--headless", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "shots-"))}`, "about:blank",
], { stdio: "ignore" });

try {
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      target = list.find((t) => t.type === "page");
    } catch { await sleep(200); }
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const evaluate = async (expression) =>
    (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  // The phone's clock is moved to about 11:00, whatever time it really is, so "Mensa in 25 min",
  // the lunch menu and "at uni since 08:15" look like a normal day at uni (the pictures show
  // no time zone). Chrome takes a fixed-offset zone such as Etc/GMT-5 (= UTC+5).
  await send("Emulation.setTimezoneOverride", { timezoneId: ZONE });

  // The Mensa (Campus tab) asks OpenMensa for the menu: answer it here with made-up dishes for today and
  // the next days (prices and tags in OpenMensa's own shape).
  await send("Fetch.enable", { patterns: [{ urlPattern: "https://openmensa.org/*" }] });
  ws.addEventListener("message", (e) => {
    const msg = JSON.parse(e.data);
    if (msg.method !== "Fetch.requestPaused") return;
    send("Fetch.fulfillRequest", {
      requestId: msg.params.requestId,
      responseCode: 200,
      responseHeaders: [
        { name: "Content-Type", value: "application/json" },
        { name: "Access-Control-Allow-Origin", value: "*" },
      ],
      body: Buffer.from(JSON.stringify(fakeMenu())).toString("base64"),
    }).catch(() => {});
  });

  const session = await (await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })).json();
  session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
  // The newest "What's new" tour counts as seen, so it doesn't open over the screen.
  const newestTour = [...readFileSync("src/features/whats-new/tours.ts", "utf8").matchAll(/^    id: "(\d{4}-\d{2}-\d{2}[a-z]?)"/gm)].at(-1)[1];
  // A made-up library card number, typed in (not a real one).
  const libraryCard = JSON.stringify({
    userId: session.user.id, number: "20481337", format: "code128", isTyped: true, addedAt: new Date().toISOString(),
  });

  async function open(path, appearance) {
    await send("Page.navigate", { url: `${APP}${path}` });
    await sleep(2500);
    await evaluate(`(() => {
      localStorage.setItem("sb-127-auth-token", ${JSON.stringify(JSON.stringify(session))});
      localStorage.setItem("uni-radar.intro-seen", "yes");
      for (const key of ["iphone-setup", "detection", "feedback", "notifications"]) {
        localStorage.setItem("uni-radar." + key + "-card-dismissed", "yes");
      }
      localStorage.setItem("uni-radar.tips-seen", JSON.stringify(["you", "here", "plan"]));
      // The one-time Everyone question and "look around first" screens are answered already.
      localStorage.setItem("uni-radar.everyone-question-answered", ${JSON.stringify(JSON.stringify([session.user.id]))});
      localStorage.setItem("uni-radar.looked-around", ${JSON.stringify(JSON.stringify([session.user.id]))});
      localStorage.setItem("uni-radar.whats-new-seen", ${JSON.stringify(newestTour)});
      localStorage.setItem("uni-radar.wallet.library-card", ${JSON.stringify(libraryCard)});
      localStorage.setItem("uni-radar.appearance", "${appearance}");
      // The Campus tab opens on the part used last: the Mensa for the README picture.
      localStorage.setItem("uni-radar.campus-part", "mensa");
    })()`);
    await send("Page.navigate", { url: `${APP}${path}` });
    await sleep(5000);
  }

  // Taps the innermost element whose text matches the pattern `text` (a regular expression:
  // the app puts non-breaking spaces in some labels), like a finger (RN web listens to pointers).
  async function tap(text) {
    const box = await evaluate(`(() => {
      const el = [...document.querySelectorAll("*")].find((e) => e.childElementCount === 0 && new RegExp(${JSON.stringify(text)}).test(e.textContent));
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (!box) throw new Error(`no element with text ${text}`);
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
    }
    await sleep(1200);
  }

  async function scrollTo(text) {
    await evaluate(`(() => {
      const el = [...document.querySelectorAll("*")].find((e) => e.childElementCount === 0 && e.textContent.trim().toLowerCase() === ${JSON.stringify(text.toLowerCase())});
      if (!el) return "missing";
      // React Native Web's ScrollView is a div with its own scrolling, not the page.
      let box = el.parentElement;
      while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      if (!box) return "no scroller";
      box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
      return "ok";
    })()`).then((r) => { if (r !== "ok") throw new Error("scroll: " + r); });
    await sleep(800);
  }

  async function shot(name) {
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(outDir, `${name}.png`), Buffer.from(data, "base64"));
    console.log("saved", name);
  }

  for (const appearance of ["light", "dark"]) {
    await open("/", appearance);
    await shot(`radar-${appearance}`);
    await scrollTo("Plans");
    await shot(`plans-${appearance}`);
    await open("/", appearance);
    await tap("tap\\s+to\\s+add\\s+a\\s+note");
    await shot(`status-${appearance}`);
    // Paul's friend request only exists for this shot: on the radar it would push the list down.
    sql(`insert into private.friendships (user_a, user_b, requested_by, status)
         select least(l.id, f.id), greatest(l.id, f.id), f.id, 'pending'
         from public.profiles l, public.profiles f where l.display_name = 'Lena' and f.display_name = 'Paul'
         on conflict do nothing`);
    await open("/groups", appearance);
    await shot(`groups-${appearance}`);
    sql(`delete from private.friendships where status = 'pending'`);
    await open("/campus-map", appearance);
    await shot(`campus-map-${appearance}`);
    await open("/campus", appearance);
    await shot(`mensa-${appearance}`);
    await open("/wallet", appearance);
    await shot(`wallet-${appearance}`);
  }
  ws.close();
} finally {
  chrome.kill();
}
