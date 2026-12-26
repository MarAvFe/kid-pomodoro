// Drives the real page in headless Chrome with real touches, moving the page's clock forward between checks.
// Usage: node tests/run.mjs <chrome> <base_url> <part> [screenshot_dir]   (selftest.sh runs every part at once)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [chrome, base, part, shots] = process.argv.slice(2);
const profile = mkdtempSync(join(tmpdir(), "kid-pomodoro-chrome-"));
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
const open = async (query = "") => {
  await send("Page.navigate", { url: base + query });
  while (!(await js("document.readyState === 'complete' && typeof HOLDS === 'object'"))) await sleep(50);
};
const shot = async (name) => {
  if (!shots) return;
  await sleep(4200); // let the fade finish
  writeFileSync(join(shots, `${name}.png`), Buffer.from((await send("Page.captureScreenshot")).result.data, "base64"));
};

const touch = (type, x, y) => send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
let W, H;
const setSize = async (w, h) => { W = w; H = h; await size(w, h); };
const center = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
const hold = async (sel, ms) => { const p = await center(sel); await touch("touchStart", ...p); await sleep(ms); await touch("touchEnd"); await sleep(50); };
const mash = async (n) => {
  for (let i = 0; i < n; i++) {
    await touch("touchStart", Math.random() * W, Math.random() * H);
    if (i % 2) await touch("touchMove", Math.random() * W, Math.random() * H);
    await touch("touchEnd");
  }
};
const left = () => js("(phaseMs(session) - elapsed(session, Date.now())) / MINUTE");
const near = (actual, expected, what) => eq(Math.abs(actual - expected) < 0.1, true, `${what} (${actual}, expected about ${expected})`);
// Times are typed with the real +/- buttons.
const retimeTo = async (label, steps) => {
  await js("openPanel()");
  for (const step of steps) await js(`panel.querySelector('[aria-label="${label} ${step}"]').click()`);
  await press("Guardar");
};
const panelOpen = () => js("!panel.hidden");
const press = (label) => js(`[...panel.querySelectorAll("button")].find((b) => b.textContent.startsWith(${JSON.stringify(label)})).click()`);
const command = async (label) => { await js("openPanel()"); await press(label); };
const phase = () => js("session ? session.phase : 'idle'");
const now = () => js("[...document.querySelectorAll('.block')].findIndex((b) => b.classList.contains('now'))");

let checks = 0;
const eq = (actual, expected, what) => { checks++; if (actual !== expected) throw new Error(`${what}: expected ${expected}, got ${actual}`); };

const ADMIN = "[data-hold=admin]", START = "[data-hold=next]";
const parts = {
  // Holding the first drawing opens the panel; anything shorter or sliding does not.
  async hold() {
    await command("20 y"); await skip(12);
    await hold(ADMIN, 3000); eq(await panelOpen(), false, "a 3 s hold opens nothing");
    const [x, y] = await center(ADMIN);
    await touch("touchStart", x, y); await touch("touchMove", x + 300, y); await sleep(5300); await touch("touchEnd");
    eq(await panelOpen(), false, "a finger that slides away opens nothing");
    eq(await js("document.querySelector('[data-hold=admin]').classList.contains('past')"), true, "the first drawing is already gray");
    await hold(ADMIN, 5300); eq(await panelOpen(), true, "a 5 s hold on it opens the panel");
    await setSize(1024, 552);
    eq(await js("panel.scrollHeight <= panel.clientHeight"), true, "the panel needs no scrolling on the tablet");
    await setSize(1024, 600);
    eq(await js("panel.querySelector('a').href"), "https://github.com/MarAvFe/kid-pomodoro#readme", "the panel links to the README");
    await shot("panel");
  },
  async holdEverywhere() {
    await hold(ADMIN, 5300); eq(await panelOpen(), true, "blank screen"); await press("20 y");
    await skip(21); await hold(ADMIN, 5300); eq(await panelOpen(), true, "green screen"); await press("Cerrar");
  },

  // Both alerts wait for the parent; the child's taps do nothing.
  async stages() {
    await command("20 y"); eq(await now(), 0, "first block");
    const start = await js("session.start");
    await mash(40); eq(await js("session.start"), start, "taps and swipes change nothing"); eq(await panelOpen(), false, "taps never open the panel");
    await skip(12); eq(await now(), 2, "12 min in"); await shot("work");
    await skip(300); eq(await phase(), "ready", "wait over"); await shot("ready");
    await skip(600); await mash(40); eq(await phase(), "ready", "green waits, taps or not");
    await hold(START, 1800); eq(await phase(), "play", "holding the button starts play"); near(await left(), 5, "full play time after a late call");
    await skip(300); eq(await phase(), "done", "play over"); await shot("done");
    await skip(600); await mash(40); eq(await phase(), "done", "that one waits too");
    await hold(START, 1800); eq(await phase(), "work", "and the button starts the next wait"); near(await left(), 20, "full wait"); eq(await now(), 0, "drawings are fresh");
  },

  async resume() {
    await command("20 y"); await skip(12); await open(); eq(await now(), 2, "reload keeps the block");
    await command("Pausar"); await skip(30); eq(await now(), 2, "paused time does not count");
    await open(); eq(await now(), 2, "a pause survives a reload");
    await command("Seguir"); await skip(4); eq(await now(), 3, "resumed");
    await sleep(5500); // no action from anyone, so only the timer can have saved since the clock moved
    eq(await js("Date.now() - JSON.parse(localStorage.getItem(KEY)).seen < 5300"), true, "state is written every 5 s");
    await js("save()"); await setOffset(-99999); await open(); eq(await now(), 3, "a lost clock keeps the time already waited"); near(await left(), 3.9, "to within seconds");
    await setOffset(offset / 60000 + 60); await open(); eq(await phase(), "ready", "wait ended while closed");
    await js("localStorage.setItem(KEY, '{broken')"); await open(); eq(await phase(), "idle", "broken storage is ignored");
    await js(`localStorage.setItem(KEY, JSON.stringify({ preset: { work: 4, workMin: 5 }, phase: "work", start: Date.now() }))`); await open(); eq(await phase(), "idle", "a session from the old version is ignored");
  },

  // The parent's own examples, then the other controls.
  async admin() {
    await js("PRESETS.push({ name: 'cinco', wait: 5, play: 5, block: 5, rounds: 1 }, { name: 'quince', wait: 15, play: 5, block: 5, rounds: 1 })");
    await command("cinco"); await skip(3); await retimeTo("Espera", ["más 5"]); near(await left(), 7, "5 -> 10 with 3 passed");
    await command("Detener"); eq(await phase(), "idle", "stop is instant");
    await command("quince"); await skip(11); await retimeTo("Espera", ["menos 5"]); near(await left(), 1, "15 -> 10 with 11 passed");
    eq(await phase(), "work", "no surprise alarm"); await skip(1.1); eq(await phase(), "ready", "and the alarm comes a minute later");
    await command("Reiniciar la espera"); near(await left(), 10, "restart uses the new time");
    await skip(9.5); await retimeTo("Juego", ["más 5"]); near(await left(), 0.5, "changing play time leaves the wait alone");
    await command("Pausar"); await skip(20); await retimeTo("Espera", ["más 5"]); near(await left(), 5.5, "editing while paused"); await command("Seguir"); near(await left(), 5.5, "then going on");
    await command("Pasar"); eq(await phase(), "ready", "next: green"); await command("Empezar a jugar"); near(await left(), 10, "next: play");
    await skip(9); await command("Reiniciar el juego"); near(await left(), 10, "restart play");
    await command("Terminar el juego"); eq(await phase(), "done", "next: done"); await command("Empezar la espera"); eq(await phase(), "work", "next: wait");
    await js("openPanel()"); await js(`for (let i = 0; i < 9; i++) panel.querySelector('[aria-label="Espera menos 5"]').click()`); await press("Cerrar"); near(await left(), 15, "closing without saving changes nothing");
    await command("Detener"); await js("openPanel()"); await js(`panel.querySelector('[aria-label="Espera más 1"]').click()`); await press("Empezar con"); near(await left(), 21, "a custom wait");
    eq(await js("document.querySelectorAll('.block').length"), 6, "21 min = 5 drawings, plus play");
  },

  async hours() {
    await command("40 y 20, tres"); eq(await js("document.querySelectorAll('.block').length"), 18, "18 blocks");
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 4; b++) { eq(await phase(), "work", `round ${r} work`); eq(await now(), r * 6 + b, "work block"); await skip(10.01); }
      eq(await phase(), "ready", `round ${r} ready`); await command("Empezar a jugar");
      for (let b = 4; b < 6; b++) { eq(await phase(), "play", `round ${r} play`); eq(await now(), r * 6 + b, "play block"); await skip(10.01); }
      eq(await phase(), "done", `round ${r} done`); await command("Empezar la espera");
    }
    eq(await now(), 0, "after the last round it starts over");
  },

  async layout() {
    const fits = "[...document.querySelectorAll('.block, .start, .big, .slogan, .hint')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })";
    const everywhere = async (what) => { for (const [w, h] of [[1024, 552], [1024, 600], [390, 740], [740, 340], [320, 480]]) { await setSize(w, h); await sleep(60); eq(await js(fits), true, `${what} fits in ${w}x${h}`); } };
    await everywhere("start screen"); await setSize(1024, 600);
    await js("PRESETS.push({ name: 'enorme', wait: 300, play: 60, block: 5, rounds: 4 })");
    await command("enorme"); await everywhere("the biggest session");
    eq(await js("new Set([...document.querySelectorAll('.block')].map((b) => b.getBoundingClientRect().top)).size"), 8, "12 drawings per round take two rows");
    await command("Pasar"); await everywhere("green screen"); await command("Empezar"); await command("Terminar"); await everywhere("played screen");
    await command("Detener"); await setSize(1024, 600); await command("40 y 20, tres"); await skip(41); await command("Empezar"); await skip(21); await command("Empezar"); await skip(5); await everywhere("three hours");
    await setSize(1024, 600); await shot("three-hours");
  },

  async extras() {
    await js("DRAWINGS.push('drawings/missing.jpg', 'favicon.svg')"); await command("20 y"); await sleep(400);
    eq(await js("[...document.querySelectorAll('.block')].slice(0, 2).map((b) => b.firstElementChild.tagName.toLowerCase()).join()"), "svg,img", "missing drawing falls back to a shape");
    await open("?speed=600"); eq(await phase(), "idle", "a sped-up page has its own session");
    await command("20 y"); await sleep(1500); eq(await phase(), "work", "speed: not yet"); await sleep(1000); eq(await phase(), "ready", "speed: 20 min in 2 s");
  },
  async limits() {
    await command("20 y"); await skip(3);
    await retimeTo("Espera", Array(12).fill("más 30")); near(await left(), 297, "the wait stops at 300");
    eq(await js("document.querySelectorAll('.block').length"), 11, "300 min = 10 drawings of 30, plus play");
    await js("openPanel()"); eq(await js("panel.querySelector('.stepper').textContent.startsWith('Espera: 300 min (hasta 300)')"), true, "the limit is shown");
    await setSize(360, 740); eq(await js("panel.scrollWidth <= panel.clientWidth && [...panel.querySelectorAll('button')].every((b) => b.scrollWidth <= b.clientWidth)"), true, "the buttons fit on a phone"); await setSize(1024, 600);
    await press("Cerrar"); await retimeTo("Espera", Array(12).fill("menos 30")); near(await left(), 1, "and at 1");
    await retimeTo("Espera", ["más 30"]); eq(await js("session.preset.wait"), 30, "from 1, +30 is 30");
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
