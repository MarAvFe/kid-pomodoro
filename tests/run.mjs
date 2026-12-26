// Drives the real page in headless Chrome with real touches, moving the page's clock forward between checks.
// Usage: node tests/run.mjs <chrome> <base_url> <part> [screenshot_dir]   (selftest.sh runs every part at once)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [chrome, base, part, shots] = process.argv.slice(2);
const profile = mkdtempSync(join(tmpdir(), "cuanto-falta-chrome-"));
const proc = spawn(chrome, ["--headless", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0",
  `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const finish = (code, text) => {
  console.log(text);
  proc.once("exit", () => { rmSync(profile, { recursive: true, force: true }); process.exit(code); });
  proc.kill();
};
setTimeout(() => finish(1, `FAIL ${part}: timed out`), 60000);
process.on("uncaughtException", (e) => finish(1, `FAIL ${part}: ${e.message}`));

const wsUrl = await new Promise((r) => { let b = ""; proc.stderr.on("data", (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const page = (await (await fetch(`http://127.0.0.1:${new URL(wsUrl).port}/json/list`)).json()).find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description);
  pending.get(m.id)?.(m); pending.delete(m.id);
});
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => {
  const r = (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result;
  if (r.exceptionDetails) throw new Error(`${expression}: ${r.exceptionDetails.exception?.description}`);
  return r.result.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setTouchEmulationEnabled", { enabled: true });
const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });

// The page's clock = real clock + offset, also after a reload.
let offset = 0, script;
async function setOffset(min) {
  offset = min * 60000;
  if (script) await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: script });
  script = (await send("Page.addScriptToEvaluateOnNewDocument", { source: `{ const real = Date.now; window.offset = ${offset}; Date.now = () => real() + window.offset; }` })).result.identifier;
}
const skip = async (min) => { await setOffset(offset / 60000 + min); await js(`window.offset = ${offset}; render()`); };
const open = async (query = "") => { await send("Page.navigate", { url: base + query }); await sleep(500); };
const shot = async (name) => {
  if (!shots) return;
  await sleep(4200); // let the fade finish
  writeFileSync(join(shots, `${name}.png`), Buffer.from((await send("Page.captureScreenshot")).result.data, "base64"));
};

const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
let W, H;
const setSize = async (w, h) => { W = w; H = h; await size(w, h); };
const hold = async (ms) => { await touch("touchStart", W - 30, 30); await sleep(ms); await touch("touchEnd"); await sleep(50); };
const panelOpen = () => js("!panel.hidden");
const press = (label) => js(`[...panel.querySelectorAll("button")].find((b) => b.textContent.startsWith(${JSON.stringify(label)})).click()`);
const command = async (label) => { await js("openPanel()"); await press(label); };
const phase = () => js("session ? session.phase : 'idle'");
const now = () => js("[...document.querySelectorAll('.block')].findIndex((b) => b.classList.contains('now'))");

let checks = 0;
const eq = (actual, expected, what) => { checks++; if (actual !== expected) throw new Error(`${what}: expected ${expected}, got ${actual}`); };

const parts = {
  async corner() {
    // The parent's hidden corner
    await hold(3000); eq(await panelOpen(), false, "a 3 s press opens nothing");
    await touch("touchStart", W - 30, 30); await touch("touchMove", W - 400, 300); await sleep(5300); await touch("touchEnd");
    eq(await panelOpen(), false, "a finger that slides away opens nothing");
    await hold(5300); eq(await panelOpen(), true, "a 5 s press opens the panel");
    await shot("panel");
  },
  async session() {
    // 20 + 5, with random touching all over
    await command("20 min"); eq(await phase(), "work", "preset starts"); eq(await now(), 0, "first block");
    const saved = await js("localStorage.getItem(KEY)");
    for (let i = 0; i < 60; i++) {
      await touch("touchStart", Math.random() * W, Math.random() * H);
      if (i % 2) await touch("touchMove", Math.random() * W, Math.random() * H);
      await touch("touchEnd");
    }
    eq(await js("localStorage.getItem(KEY)"), saved, "taps and swipes change nothing");
    eq(await panelOpen(), false, "taps and swipes never open the panel");
    await skip(12); eq(await now(), 2, "12 min in"); await shot("work");
    await open(); eq(await now(), 2, "reload keeps the block");
    await command("Pausar"); await skip(30); eq(await now(), 2, "paused time does not count");
    await open(); eq(await now(), 2, "a pause survives a reload");
    await command("Seguir"); await skip(4); eq(await now(), 3, "resumed");
    await setOffset(offset / 60000 + 60); await open(); eq(await phase(), "ready", "wait ended while closed"); await shot("ready");
    await skip(600); eq(await phase(), "ready", "ready waits for the parent");
    await command("Empezar a jugar"); eq(await phase(), "play", "play starts"); eq(await now(), 4, "full play time after a late call");
    await skip(5.1); eq(await phase(), "done", "session ends"); await shot("done");
  },
  async hours() {
    // Three hours, every state in order
    await command("3 horas");
    eq(await js("document.querySelectorAll('.block').length"), 18, "18 blocks");
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 4; b++) { eq(await phase(), "work", `round ${r} work`); eq(await now(), r * 6 + b, "work block"); await skip(10.01); }
      eq(await phase(), "ready", `round ${r} ready`);
      await command("Empezar a jugar");
      for (let b = 4; b < 6; b++) { eq(await phase(), "play", `round ${r} play`); eq(await now(), r * 6 + b, "play block"); await skip(10.01); }
    }
    eq(await phase(), "done", "three hours end");
  },
  async layout() {
    // Every block visible on the tablet and on phones, both ways up
    await command("3 horas"); await skip(75);
    await command("Empezar a jugar"); await skip(21);
    const fits = "[...document.querySelectorAll('.block')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })";
    for (const [w, h] of [[1024, 552], [1024, 600], [390, 740], [740, 340], [320, 480]]) { await setSize(w, h); await sleep(100); eq(await js(fits), true, `18 blocks fit in ${w}x${h}`); }
    await setSize(390, 740); await shot("phone"); await setSize(1024, 600); await shot("three-hours");
  },
  async faults() {
    // Ending, bad clock, broken storage, missing drawing, speed
    await command("20 min"); await command("Terminar"); eq(await phase(), "work", "one tap does not end"); await press("¿Seguro?"); eq(await phase(), "idle", "second tap ends");
    await command("20 min"); await skip(-9999); eq(await now(), 0, "clock reset restarts the wait"); await skip(5.1); eq(await now(), 1, "and it moves on");
    await js("localStorage.setItem(KEY, '{broken')"); await open(); eq(await phase(), "idle", "broken storage is ignored");
    await js("DRAWINGS.push('drawings/missing.jpg', 'favicon.svg')"); await command("20 min"); await sleep(400);
    eq(await js("[...document.querySelectorAll('.block')].slice(0, 2).map((b) => b.firstElementChild.tagName.toLowerCase()).join()"), "svg,img", "missing drawing falls back to a shape");
    await open("?speed=600"); eq(await phase(), "idle", "a sped-up page has its own session");
    await command("20 min"); await sleep(1500); eq(await phase(), "work", "speed: not yet"); await sleep(1000); eq(await phase(), "ready", "speed: 20 min in 2 s");
  },
  async autoclose() {
    await js("openPanel()"); await sleep(14000); eq(await panelOpen(), true, "panel still open at 14 s"); await sleep(1300); eq(await panelOpen(), false, "panel closes after 15 s");
  },
};

await setSize(1024, 600); await setOffset(0); await open();
eq(await phase(), "idle", "first visit");
await parts[part]();
if (errors.length) throw new Error(errors.join("\n"));
finish(0, `ok ${part} (${checks} checks)`);
