// README screenshots: phone-sized (390×844 @3x) PNGs of the local web app, taken with headless
// Chrome through its DevTools protocol (Node's built-in WebSocket, no dependencies).
//
//   bash scripts/seed-screenshot-data.sh                      # made-up people, local DB only
//   EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 \
//   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local key> npx expo start --web --port 8099
//   node scripts/take-screenshots.mjs <outDir> lena@screenshots.local <password from the seed>
//
// Then scale for the README: sips -Z 1300 <png> --out docs/screenshots/<name>.png
import { execSync, spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Buffer } from "node:buffer";

const [outDir, email, password] = process.argv.slice(2);
const APP = "http://localhost:8099";
const API = "http://127.0.0.1:54321";
// The local stack's publishable key (never the live project's).
const KEY = JSON.parse(execSync("npx supabase status -o json", { stdio: ["ignore", "pipe", "ignore"] })).PUBLISHABLE_KEY;
const PORT = 9333;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", [
  "--headless", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`,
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

  const session = await (await fetch(`${API}/auth/v1/token?grant_type=password`, {
    method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })).json();
  session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;

  async function open(path, appearance) {
    await send("Page.navigate", { url: `${APP}${path}` });
    await sleep(2500);
    await evaluate(`(() => {
      localStorage.setItem("sb-127-auth-token", ${JSON.stringify(JSON.stringify(session))});
      localStorage.setItem("uni-radar.intro-seen", "yes");
      localStorage.setItem("uni-radar.iphone-setup-card-dismissed", "yes");
      localStorage.setItem("uni-radar.appearance", "${appearance}");
    })()`);
    await send("Page.navigate", { url: `${APP}${path}` });
    await sleep(5000);
  }

  // Taps the element whose own text is exactly `text`, like a finger (RN web listens to pointers).
  async function tap(text) {
    const box = await evaluate(`(() => {
      const el = [...document.querySelectorAll("*")].find((e) => e.childElementCount === 0 && e.textContent.trim() === ${JSON.stringify(text)});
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
    await tap("Add a note for your friends");
    await shot(`status-${appearance}`);
  }
  ws.close();
} finally {
  chrome.kill();
}
