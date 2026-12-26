# Developing kid-pomodoro

Plain static files, no build step: `config.js` (presets, drawings), `app.js` (session logic, then storage, pictures,
child's screen, parent's panel), `style.css`, `index.html`.

- Run: `python3 -m http.server`, then `http://localhost:8000/?speed=60` (a minute lasts a second; its session is kept
  apart from the real one).
- Test: `./selftest.sh`. It drives the page in headless Chrome with real touches and a shifted clock, and must print
  `SELFTEST PASS`. Set `CHROME=` to choose the browser. `./selftest.sh docs/screenshots` also saves screenshots.
- `drawings/` is git-ignored, because a child's drawings are private.

## Home server copy (rocket, LAN only)

`http://192.168.8.250:8471/`, container `kid-pomodoro`, files in `~/kid-pomodoro/`. Update it with:

```
scp index.html style.css app.js config.js favicon.svg rocket:kid-pomodoro/
```

This overwrites `config.js` there; leave it out of the command once that copy lists private drawings.
