"use strict";

// ---- Session logic: no DOM, no storage. Progress always comes from timestamps, because tablets sleep. ----

// ?speed=60 makes a minute last a second.
const SPEED = Number(new URLSearchParams(location.search).get("speed")) || 1;
const MINUTE = 60000 / SPEED;

const newSession = (preset, now) => ({ preset, phase: "work", round: 0, start: now, pausedAt: null });

const phaseMs = (s) => (s.phase === "work" ? s.preset.work * s.preset.workMin : s.preset.play * s.preset.playMin) * MINUTE;

// Move the session to where it should be at `now`. "ready" and "done" only end when the parent acts.
function advance(s, now) {
  // A tablet that lost its clock can wake up in the past; restart the current phase instead of waiting for years.
  if (now < (s.pausedAt ?? s.start)) { s.start = now; if (s.pausedAt) s.pausedAt = now; }
  while (!s.pausedAt && (s.phase === "work" || s.phase === "play") && now - s.start >= phaseMs(s)) {
    const end = s.start + phaseMs(s);
    if (s.phase === "work") s.phase = "ready";
    else if (s.round + 1 < s.preset.rounds) { s.phase = "work"; s.round += 1; }
    else s.phase = "done";
    s.start = end;
  }
}

// Index of the current block, counting every block of the session.
function currentBlock(s, now) {
  const p = s.preset, inPlay = s.phase === "play";
  const done = Math.floor(((s.pausedAt ?? now) - s.start) / ((inPlay ? p.playMin : p.workMin) * MINUTE));
  return s.round * (p.work + p.play) + (inPlay ? p.work : 0) + done;
}

// ---- Storage ----

const KEY = SPEED === 1 ? "cuanto-falta" : `cuanto-falta-x${SPEED}`; // a sped-up test never touches the real session

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s?.preset && Number.isFinite(s.start) ? s : null;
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
  const { work, play, rounds } = session.preset;
  screenEl.style.setProperty("--cols", work + play);
  screenEl.style.setProperty("--rows", rounds);
  screenEl.replaceChildren();
  for (let r = 0; r < rounds; r++) {
    const row = document.createElement("div");
    row.className = "row";
    for (let i = 0; i < work; i++) row.append(picture(r * work + i));
    for (let i = 0; i < play; i++) {
      const box = document.createElement("div");
      box.className = "block play";
      box.innerHTML = BALL;
      row.append(box);
    }
    screenEl.append(row);
  }
}

function render() {
  const now = Date.now();
  if (session) {
    const before = session.phase + session.start;
    advance(session, now);
    if (session.phase + session.start !== before) { save(); if (!panel.hidden) drawPanel(); }
  }
  const phase = session ? session.phase : "idle";
  const view = phase === "work" || phase === "play" ? "board" : phase;
  if (view !== drawn) {
    drawn = view;
    screenEl.className = view;
    if (view === "board") drawBoard();
    if (view === "ready") screenEl.innerHTML = `<div class="picture">${BALL}</div><p class="big">¡A jugar!</p>`;
    if (view === "done") screenEl.innerHTML = '<p class="big">Terminamos</p>';
    if (view === "idle") screenEl.innerHTML = '<p class="hint">Para empezar, mantené presionada por 5 segundos la esquina de arriba a la derecha.</p>';
  }
  if (view === "board") {
    screenEl.classList.toggle("paused", Boolean(session.pausedAt));
    const current = currentBlock(session, now);
    screenEl.querySelectorAll(".block").forEach((b, i) => {
      b.classList.toggle("past", i < current);
      b.classList.toggle("now", i === current);
    });
  }
}

// ---- Parent's panel ----

const panel = document.getElementById("panel");
const corner = document.getElementById("corner");
let closeTimer, holdTimer;

function button(label, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.addEventListener("click", onClick);
  panel.append(b);
  return b;
}
// Every action saves, closes the panel and redraws.
const action = (fn) => () => { fn(); save(); closePanel(); render(); };

function drawPanel() {
  panel.replaceChildren();
  if (!session || session.phase === "done") {
    for (const p of PRESETS) button(p.name, action(() => { session = newSession(p, Date.now()); drawn = null; goFullscreen(); keepAwake(); }));
  } else {
    if (session.phase === "ready") button("Empezar a jugar", action(() => { session.phase = "play"; session.start = Date.now(); }));
    else if (session.pausedAt) button("Seguir", action(() => { session.start += Date.now() - session.pausedAt; session.pausedAt = null; }));
    else button("Pausar", action(() => { session.pausedAt = Date.now(); }));
    let sure = false;
    const end = button("Terminar", () => {
      if (sure) return action(() => { session = null; })();
      sure = true;
      end.textContent = "¿Seguro? Tocá otra vez para terminar";
    });
  }
  button("Cerrar", closePanel);
}
function keepPanelOpen() { clearTimeout(closeTimer); closeTimer = setTimeout(closePanel, 15000); }
function openPanel() { panel.hidden = false; drawPanel(); keepPanelOpen(); }
function closePanel() { panel.hidden = true; clearTimeout(closeTimer); }
panel.addEventListener("pointerdown", keepPanelOpen);

const cancelHold = () => clearTimeout(holdTimer);
corner.addEventListener("pointerdown", () => { cancelHold(); holdTimer = setTimeout(openPanel, 5000); });
corner.addEventListener("pointermove", (e) => {
  const r = corner.getBoundingClientRect();
  if (e.clientX < r.left || e.clientY > r.bottom) cancelHold();
});
for (const type of ["pointerup", "pointercancel", "pointerleave"]) corner.addEventListener(type, cancelHold);
document.addEventListener("contextmenu", (e) => e.preventDefault());

// Both are extras: plain http (the home server) and some phones don't offer them.
function goFullscreen() { document.documentElement.requestFullscreen?.().catch(() => {}); }
function keepAwake() { if (session && !document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); }
document.addEventListener("visibilitychange", () => { keepAwake(); render(); });

keepAwake();
render();
setInterval(render, 250);
