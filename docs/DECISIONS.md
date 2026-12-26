# Decisions

Format: reading taken — reason — how to change.

## Setup (2026-12-26)
- **Row of drawings, no growing tree and no moving character.** — He already counts down on a calendar, and a walking character would invite him to rush it. — `drawBoard()` in `app.js`.
- **First preset is 20 + 5 minutes, one round, in 5-minute blocks; the brief's three presets follow.** — The parent asked to start there; one round shows only the next answer. — `config.js`; set `rounds` to repeat it.
- **"Shared" means one screen that parent and child both look at, not a session synced between phones.** — The brief excludes sync. — Syncing would need a server.
- **Served over http(s); `file://` is not a target and was not tested.** — One static page covers phones and the tablet. — Nothing in the code prevents `file://`.
- **Modern CSS and JavaScript instead of the brief's ES5.** — The tablet has Firefox 143. — Would need a rewrite for its WebView 37.
- **No service worker.** — An open page keeps working offline, but reopening it needs the server. — Add one for the https copy if phones need it.
- **Rocket hosts the tablet's copy, not reggie.** — It is always on and needs no change to reggie's proxy or firewall. — `docker rm -f cuanto-falta` on rocket.
- **The idle screen has one small line saying how to start.** — Strangers on the public page could not find the hidden corner. The brief wanted it blank. — The "idle" line in `render()`.
- **A paused session has a dashed outline.** — A forgotten pause would leave the child waiting with no sign. — `.paused` in `style.css`.
- **PROMPT.md leaves out two family details, marked [...].** — The repo may become public. — Restore them from the original brief.
