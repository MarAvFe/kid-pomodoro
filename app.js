"use strict";

// ---- Session logic: no DOM, no storage. Progress always comes from timestamps, because tablets sleep. ----

// ?speed=60 makes a minute last a second.
const SPEED = Number(new URLSearchParams(location.search).get("speed")) || 1;
const MINUTE = 60000 / SPEED;

// Phases: work -> ready -> play -> done -> work (next round). Only a parent leaves "ready" and "done".
// `seen` is the last time the page was alive; it is what survives if the tablet loses its clock.
const newSession = (preset, now) => ({ preset, phase: "work", round: 0, start: now, pausedAt: null, seen: now });

const isRunning = (s) => s.phase === "work" || s.phase === "play";
const phaseMs = (s) => (s.phase === "work" ? s.preset.wait : s.preset.play) * MINUTE;
const elapsed = (s, now) => (s.pausedAt ?? now) - s.start;

function enter(s, phase, now) { s.phase = phase; s.start = now; s.pausedAt = null; }

function next(s, now) {
  if (s.phase === "done") s.round = (s.round + 1) % s.preset.rounds; // after the last round it starts over
  enter(s, { work: "ready", ready: "play", play: "done", done: "work" }[s.phase], now);
}

// Run the current stage again from zero; on a finished screen that is the stage that just ended.
function restart(s, now) { enter(s, s.phase === "work" || s.phase === "ready" ? "work" : "play", now); }

function advance(s, now) {
  if (now < s.seen) { // the clock went backwards: keep the time already waited
    s.start += now - s.seen;
    if (s.pausedAt) s.pausedAt += now - s.seen;
  }
  s.seen = now;
  if (isRunning(s) && !s.pausedAt && elapsed(s, now) >= phaseMs(s)) next(s, now);
}

// Change the times of a running session. Time already waited counts; if the new time is (almost) used up,
// one minute is left, so the parent can put the tablet back before the screen changes.
function retime(s, preset, now) {
  const before = phaseMs(s);
  s.preset = preset;
  s.round = Math.min(s.round, preset.rounds - 1);
  if (isRunning(s) && phaseMs(s) !== before) s.start = Math.max(s.start, (s.pausedAt ?? now) - phaseMs(s) + MINUTE);
}

// Drawings per round. Long waits get longer drawings: more than 12 would be too small to count or to hold.
function blocks(p) {
  let min = p.block;
  while (Math.ceil(p.wait / min) + Math.ceil(p.play / min) > 12) min += p.block;
  return { min, wait: Math.ceil(p.wait / min), play: Math.ceil(p.play / min) };
}

// Index of the current drawing, counting every drawing of the session.
function currentBlock(s, now) {
  const b = blocks(s.preset);
  return s.round * (b.wait + b.play) + (s.phase === "play" ? b.wait : 0) + Math.floor(elapsed(s, now) / (b.min * MINUTE));
}

// ---- Storage ----

const KEY = SPEED === 1 ? "kid-pomodoro" : `kid-pomodoro-x${SPEED}`; // a sped-up test never touches the real session

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return Number.isFinite(s?.preset?.wait) && Number.isFinite(s.start) && Number.isFinite(s.seen) ? s : null;
  } catch { return null; }
}
function save() {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch { /* private mode: the session still works, it just can't resume */ }
}

// ---- Pictures ----

const svg = (body) => `<svg viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`;
const SHAPES = [
  // sun, tree, house, fish, star, car
  svg('<g stroke="#f59e0b" stroke-width="7" stroke-linecap="round"><path d="M50 6v12M50 82v12M6 50h12M82 50h12M19 19l8 8M73 73l8 8M81 19l-8 8M27 73l-8 8"/></g><circle cx="50" cy="50" r="24" fill="#fbbf24"/>'),
  svg('<path d="M43 58h14v36H43z" fill="#8b5a2b"/><circle cx="50" cy="34" r="28" fill="#2f7d4f"/><circle cx="30" cy="48" r="17" fill="#2f7d4f"/><circle cx="70" cy="48" r="17" fill="#2f7d4f"/>'),
  svg('<path d="M20 46h60v46H20z" fill="#f2c078"/><path d="M8 50 50 12l42 38z" fill="#d1495b"/><path d="M42 62h16v30H42z" fill="#7a4419"/>'),
  svg('<path d="M66 50 94 26v48z" fill="#e8743b"/><ellipse cx="42" cy="50" rx="36" ry="24" fill="#f58a4b"/><circle cx="24" cy="44" r="5" fill="#222"/>'),
  svg('<path d="m50 6 13 29 31 3-23 21 7 31-28-16-28 16 7-31L6 38l31-3z" fill="#8e5bd0"/>'),
  svg('<path d="M22 46 34 26h32l14 20z" fill="#9cc9f0"/><path d="M6 46h88v24H6z" fill="#3b82d6"/><circle cx="27" cy="72" r="11" fill="#222"/><circle cx="73" cy="72" r="11" fill="#222"/>'),
];
const BALL = svg('<circle cx="50" cy="50" r="40" fill="#fff"/><path d="M50 10a40 40 0 0 1 35 20L50 50z" fill="#e5484d"/><path d="M85 70a40 40 0 0 1-70 0l35-20z" fill="#3b82d6"/><circle cx="50" cy="50" r="40" fill="none" stroke="#222" stroke-width="3"/>');

function picture(n) {
  const shape = SHAPES[n % SHAPES.length];
  const box = document.createElement("div");
  box.className = "block";
  box.innerHTML = shape;
  if (DRAWINGS.length) {
    const img = new Image();
    img.alt = "";
    img.onload = () => box.replaceChildren(img); // the shape stays if the drawing is missing
    img.src = DRAWINGS[n % DRAWINGS.length];
  }
  return box;
}

// ---- Child's screen ----

const screenEl = document.getElementById("screen");
let session = load();
let drawn = null; // what is on screen now, so blocks are only rebuilt when the view changes

function drawBoard() {
  const { rounds } = session.preset, { wait, play } = blocks(session.preset);
  const cols = Math.min(wait + play, 6);
  screenEl.style.setProperty("--cols", cols);
  screenEl.style.setProperty("--rows", rounds * Math.ceil((wait + play) / cols));
  screenEl.replaceChildren();
  for (let r = 0; r < rounds; r++) {
    const row = document.createElement("div");
    row.className = "row";
    for (let i = 0; i < wait; i++) row.append(picture(r * wait + i));
    for (let i = 0; i < play; i++) {
      const box = document.createElement("div");
      box.className = "block play";
      box.innerHTML = BALL;
      row.append(box);
    }
    screenEl.append(row);
  }
  screenEl.querySelector(".block").dataset.hold = "admin";
}

const START = '<button type="button" class="start" data-hold="next">▶ Mantené presionado para empezar</button>';
const big = (art, text) => `<div class="picture" data-hold="admin">${art}</div>${text}`;

function render() {
  const now = Date.now();
  if (session) {
    const { phase, start } = session;
    advance(session, now);
    if (session.start !== start) save(); // a new stage, or a corrected clock
    if (session.phase !== phase && !panel.hidden) drawPanel();
  }
  const phase = session ? session.phase : "idle";
  const view = session && isRunning(session) ? "board" : phase;
  if (view !== drawn) {
    drawn = view;
    screenEl.className = view;
    if (view === "board") drawBoard();
    if (view === "ready") screenEl.innerHTML = big(BALL, `<p class="big">¡A jugar!</p>${START}`);
    if (view === "done") screenEl.innerHTML = big(SHAPES[0], `<p class="big">Ya jugamos</p>${START}`);
    if (view === "idle") screenEl.innerHTML = big(SHAPES[0], '<p class="slogan">Ayudá a tu hijo a esperar mientras trabajás en casa</p><p class="hint">Para empezar, mantené presionado el dibujo por 5 segundos.</p>');
  }
  if (view === "board") {
    screenEl.classList.toggle("paused", Boolean(session.pausedAt));
    const current = currentBlock(session, now);
    screenEl.querySelectorAll(".block").forEach((b, i) => {
      b.classList.toggle("past", i < current);
      b.classList.toggle("now", i === current);
    });
  }
  if (!panel.hidden) panel.firstChild.textContent = status(now);
}

// ---- Parent's panel ----

const panel = document.getElementById("panel");
let closeTimer, draft; // draft = times being edited; nothing changes until they are saved

function status(now) {
  if (!session) return "¿Cuánto esperamos?";
  if (session.phase === "ready") return "Terminó la espera";
  if (session.phase === "done") return "Terminó el juego";
  const left = Math.ceil((phaseMs(session) - elapsed(session, now)) / MINUTE);
  return `${session.phase === "work" ? "Espera" : "Juego"}: faltan ${left} min${session.pausedAt ? " (en pausa)" : ""}`;
}

function button(parent, label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.addEventListener("click", onClick);
  parent.append(b);
  return b;
}
// Every action gets the current time, then saves, closes the panel and redraws.
const action = (fn) => () => { fn(Date.now()); drawn = null; closePanel(); render(); save(); };

function stepper(label, key, max, steps) {
  const row = document.createElement("div"), name = document.createElement("span"), value = document.createElement("strong");
  row.className = "stepper";
  name.textContent = label;
  value.textContent = draft[key];
  const add = (n) => button(row, n > 0 ? `+${n}` : `−${-n}`, () => {
    // From 1, +5 goes to 5, not 6: round minutes are what people want.
    const v = n === 5 && draft[key] === 1 ? 5 : draft[key] + n;
    value.textContent = draft[key] = Math.min(max, Math.max(1, v));
  }).setAttribute("aria-label", `${label} ${n > 0 ? "más" : "menos"} ${Math.abs(n)}`);
  row.append(name);
  steps.filter((n) => n < 0).forEach(add);
  row.append(value);
  steps.filter((n) => n > 0).forEach(add);
  panel.append(row);
}

function drawPanel() {
  panel.replaceChildren(document.createElement("p"));
  const start = (preset) => action((now) => { session = newSession({ ...preset }, now); goFullscreen(); keepAwake(); });
  if (session) {
    button(panel, { work: "Pasar a ¡A jugar!", ready: "Empezar a jugar", play: "Terminar el juego", done: "Empezar la espera" }[session.phase], action((now) => next(session, now)));
    if (session.pausedAt) button(panel, "Seguir", action((now) => { session.start += now - session.pausedAt; session.pausedAt = null; }));
    else if (isRunning(session)) button(panel, "Pausar", action((now) => { session.pausedAt = now; }));
    button(panel, session.phase === "work" || session.phase === "ready" ? "Reiniciar la espera" : "Reiniciar el juego", action((now) => restart(session, now)));
    button(panel, "Detener todo", action(() => { session = null; }));
  } else {
    for (const p of PRESETS) button(panel, p.name, start(p));
  }
  stepper("Espera", "wait", 120, [-5, -1, 1, 5]);
  stepper("Juego", "play", 60, [-5, -1, 1, 5]);
  stepper("Vueltas", "rounds", 4, [-1, 1]);
  if (session) button(panel, "Guardar tiempos", action((now) => retime(session, draft, now)));
  else button(panel, "Empezar con estos", start(draft));
  button(panel, "Cerrar", closePanel);
  const help = document.createElement("a");
  help.href = "https://github.com/MarAvFe/kid-pomodoro#readme";
  help.target = "_blank"; // the timer stays open behind it
  help.rel = "noopener";
  help.textContent = "¿Cómo funciona?";
  panel.append(help);
  panel.firstChild.textContent = status(Date.now());
}
function keepPanelOpen() { clearTimeout(closeTimer); closeTimer = setTimeout(closePanel, 15000); }
function openPanel() { draft = { ...(session ? session.preset : PRESETS[0]) }; panel.hidden = false; drawPanel(); keepPanelOpen(); }
function closePanel() { panel.hidden = true; clearTimeout(closeTimer); }
panel.addEventListener("pointerdown", keepPanelOpen);

// Holding is what keeps a child's taps harmless. Nothing on screen reacts while holding.
const HOLDS = {
  admin: { ms: 5000, run: openPanel },
  next: { ms: 1500, run: action((now) => next(session, now)) },
};
let holdTimer, held;
const cancelHold = () => { clearTimeout(holdTimer); held = null; };
screenEl.addEventListener("pointerdown", (e) => {
  cancelHold();
  held = e.target.closest("[data-hold]");
  if (held) holdTimer = setTimeout(HOLDS[held.dataset.hold].run, HOLDS[held.dataset.hold].ms);
});
document.addEventListener("pointermove", (e) => {
  if (!held) return;
  const r = held.getBoundingClientRect(), slack = 20; // a finger never stays perfectly still
  if (e.clientX < r.left - slack || e.clientX > r.right + slack || e.clientY < r.top - slack || e.clientY > r.bottom + slack) cancelHold();
});
for (const type of ["pointerup", "pointercancel"]) document.addEventListener(type, cancelHold);
document.addEventListener("contextmenu", (e) => e.preventDefault());

// Both are extras: plain http (the home server) and some phones don't offer them.
function goFullscreen() { document.documentElement.requestFullscreen?.().catch(() => {}); }
function keepAwake() { if (session && !document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); }
document.addEventListener("visibilitychange", () => { keepAwake(); render(); });

keepAwake();
render();
setInterval(render, 250);
setInterval(() => { if (session) save(); }, 5000);
