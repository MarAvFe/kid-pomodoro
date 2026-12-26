# Decisions

Format: reading taken — reason — how to change.

## Setup (2026-12-26)
- **Row of drawings, no growing tree and no moving character.** — He already counts down on a calendar, and a walking character would invite him to rush it. — `drawBoard()` in `app.js`.
- **First preset is 20 + 5 minutes, one round, in 5-minute blocks; the brief's three presets follow.** — The parent asked to start there; one round shows only the next answer. — `config.js`; set `rounds` to repeat it.
- **"Shared" means one screen that parent and child both look at, not a session synced between phones.** — The brief excludes sync. — Syncing would need a server.
- **Served over http(s); `file://` is not a target and was not tested.** — One static page covers phones and the tablet. — Nothing in the code prevents `file://`.
- **Modern CSS and JavaScript instead of the brief's ES5.** — The tablet has Firefox 143. — Would need a rewrite for its WebView 37.
- **No service worker.** — An open page keeps working offline, but reopening it needs the server. — Add one for the https copy if phones need it.
- **Rocket hosts the tablet's copy, not reggie.** — It is always on and needs no change to reggie's proxy or firewall. — `docker rm -f kid-pomodoro` on rocket.
- **The idle screen has one small line saying how to start.** — Strangers on the public page could not find the hidden panel. The brief wanted it blank. — The "idle" line in `render()`.
- **A paused session has a dashed outline.** — A forgotten pause would leave the child waiting with no sign. — `.paused` in `style.css`.
- **PROMPT.md leaves out two family details, marked [...].** — The repo may become public. — Restore them from the original brief.

## Waiting stages and panel (2026-12-26)
- **The start buttons need a 1.5-second hold, not a tap.** — A child's tap would start play time while nobody is there, the very thing these screens prevent. — `HOLDS.next.ms` in `app.js`.
- **After the last round the button starts over.** — Works like a repeating pomodoro; "Detener todo" ends it. — `next()` in `app.js`.
- **"Detener todo" acts at once, without the brief's confirmation.** — The parent asked for an instant stop, and the panel is already behind a 5-second hold. — `drawPanel()`.
- **Changed times add or remove drawings instead of stretching them.** — Finished drawings stay finished, so the child's count never goes backwards. At most 12 per round; longer waits get longer drawings. — `blocks()`.
- **At least one minute is left whenever a stage's time is changed.** — The parent needs time to put the tablet back. — `retime()`.
- **All drawings in a session last the same.** — One rule for the child, so the 15 + 15 preset has three play drawings, not one. — `block` in `config.js`.
- **Alerts are visual only.** — The brief says no sound. — Would go where the stage changes in `render()`.

## Name and README (2026-12-26)
- **Named kid-pomodoro; was cuanto-falta.** — The parent chose it. — Folder, repo, container and storage key share the name.
- **README in Spanish, DEVELOPING.md and the rest in English.** — The README is the parents' guide, linked from the panel. — The link is in `drawPanel()`.
- **The panel links to the README on GitHub, not to a copy on the site.** — One text to maintain. The home tablet has no internet, so the link works on phones only. — Add a help page to the site if the tablet needs it.
- **Slogan in voseo ("Ayudá... trabajás").** — Matches every other text on the page. — `index.html`, the "idle" line in `app.js`, `README.md`.

## Limits (2026-12-26)
- **Wait up to 300 minutes (was 120), play up to 60, 4 rounds, and the panel says so.** — The parent hit an unstated cap. A long wait keeps at most 12 drawings, so at 300 each one lasts 30 minutes. — The `stepper()` calls in `drawPanel()`.
