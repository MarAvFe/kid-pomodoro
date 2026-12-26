# How this project was made

An AI coding agent (Claude, in Claude Code) built this project from the prompt below. "[...]" marks family details left out.

## 1. Bootstrap prompt

> # Brief: visual wait timer for a 4-year-old
>
> Read this whole file before you write code. Section 9 lists what to ask first.
>
> ## 1. Purpose
>
> A parent works from home. His son is [...] and cannot read a clock.
> He does count down well: [...] on a calendar.
>
> This app shows a wait as a row of drawings. Drawings fade as time passes, and
> green drawings mark when the parent will come to play.
>
> The app must answer one question at a glance: **"How long until we play?"**
>
> ## 2. Success criteria
>
> - The child can point to the next play drawing without help.
> - The child looks at the screen, gets his answer, and goes back to his toys.
> - The child cannot change, stop or restart the timer.
> - The parent starts a session in under 10 seconds.
>
> ## 3. The app is boring on purpose
>
> - No sound.
> - No animation, except one slow fade when a drawing ends.
> - No reaction of any kind to a normal touch.
> - No points, rewards, characters that talk, or games.
> - No ticking digits or numbers on the child's screen.
>
> Do not add engagement features. If an idea makes the screen more interesting,
> leave it out.
>
> ## 4. Platform
>
> - Old RCA Android tablet. The Android and browser versions are not confirmed.
> - Assume no internet. Everything must work offline.
> - Plain HTML, CSS and JavaScript. No framework, build step, CDN or web fonts.
> - Write conservative JavaScript (ES5 syntax) and simple CSS (flexbox, no grid)
>   until the browser version is known.
> - It must work when opened from local storage (`file://`) and from a local
>   web server. Load settings from `config.js`, not with `fetch()`.
> - Landscape, readable from 3 metres away.
>
> Suggested files:
>
> ```
> index.html
> style.css
> app.js
> config.js        settings and presets
> drawings/        photos of the child's own drawings
> README.md        how to install on the tablet
> ```
>
> ## 5. Session model
>
> A session is a list of blocks. Each block is one drawing.
>
> | Setting | Default |
> |---|---|
> | Block length | 10 minutes |
> | Round | 4 work blocks, then 2 play blocks (40 + 20 minutes) |
> | Rounds | 3 (3 hours, 18 blocks) |
>
> All three settings must be editable in `config.js`. Include these presets:
>
> - **3 hours:** 3 rounds
> - **1 hour:** 1 round
> - **Short wait:** 3 work blocks of 5 minutes, then 1 play block of 15 minutes
>
> Block length can therefore differ between work and play.
>
> ### States
>
> 1. `IDLE`: blank, calm screen. No session.
> 2. `WORK`: work blocks fade one by one.
> 3. `PLAY_READY`: the whole screen turns green. The timer stops here and waits.
> 4. `PLAY`: the parent has arrived. Play blocks fade one by one.
> 5. `DONE`: calm end screen.
>
> `WORK` moves to `PLAY_READY` by itself. Only the parent moves `PLAY_READY` to
> `PLAY`. If a call runs late, the child does not lose play time.
> After `PLAY`, go to the next round, or to `DONE`.
>
> ### Time
>
> - Calculate progress from saved timestamps (`Date.now()`), never by counting
>   ticks. The tablet may sleep or slow its timers.
> - Save the session in `localStorage`, inside try/catch.
> - After a reload or restart, resume at the correct block.
> - If the wait ended while the page was closed, resume in `PLAY_READY`.
>
> ## 6. Child's screen
>
> - Show all blocks of the session at once, one row per round.
> - Finished blocks: faded and gray, but still visible.
> - Current block: a thick border. No blinking.
> - Future blocks: full color.
> - Play blocks: green background, plus a play picture, so color is not the only
>   signal.
> - Work blocks use the child's drawings, in order. Until they exist, use simple
>   shapes: sun, tree, house, fish, star, car.
> - Any text is in Costa Rican Spanish with voseo, and very short.
>   `PLAY_READY`: "¡A jugar!" `DONE`: "Terminamos".
>
> ## 7. Parent's controls
>
> - Hidden. Open with a 5-second press in the top right corner.
> - Give no visual hint while the corner is pressed.
> - Actions: choose a preset, start, start play, pause, end session.
> - "End session" asks for confirmation.
> - The panel closes by itself after 15 seconds without touch.
> - Block text selection, zoom, scrolling and the long-press menu.
>
> ## 8. Tablet setup (document in README.md)
>
> - Screen pinning on, with a PIN to unpin.
> - "Stay awake while charging" on, in Developer options. Do not depend on the
>   Screen Wake Lock API: old browsers and `file://` may not support it.
> - Notifications off, volume at zero, tablet plugged in, on a high shelf.
>
> ## 9. Ask the parent first
>
> 1. Which Android version and browser does the tablet have?
> 2. Is this the same tablet he uses as a second screen for his PC? If so, can it
>    do both jobs?
> 3. Does the default of 40 minutes of work and 20 of play fit his job?
>
> If he cannot answer 1, build for an old browser and continue.
>
> ## 10. Out of scope for version 1
>
> Native Android app, accounts, cloud sync, remote control from a phone,
> statistics, sounds, several children, a drawing editor.
>
> Version 1 is a one-evening build. If a feature threatens that, cut it and say so.
>
> ## 11. Acceptance tests
>
> Add a `?speed=60` URL option, so that 1 minute passes in 1 second.
>
> - [ ] A full 3-hour session runs through every state in order.
> - [ ] Reloading in the middle of a block resumes at the correct block.
> - [ ] Closing the page past the end of a wait resumes in `PLAY_READY`.
> - [ ] `PLAY_READY` stays until the parent starts play.
> - [ ] Taps, swipes and short presses change nothing.
> - [ ] A 5-second corner press opens the controls.
> - [ ] Everything works in airplane mode.
> - [ ] A missing drawing file falls back to a shape.
> - [ ] All 18 blocks fit on the tablet screen without scrolling.
>
> ## 12. Build order
>
> 1. Session logic and states, with `?speed=60`.
> 2. Child's screen with simple shapes.
> 3. Hidden parent controls.
> 4. Save and resume.
> 5. Test on the real tablet, then write README.md.
> 6. Add the child's drawings.
>
> I was thinking this is similar to those apps that help people focus away from their home, like this app that grows a forest. idk if growing a plant/tree is the best for his age or another concept to show progress.

**Clarifying questions:**

| Question | Answer |
|---|---|
| Do 40 minutes of work and 20 of play fit your job, starting with a short wait? | Yes; start with a 20 min wait and 5 min of play |
| Can another device take over the tablet's second-screen job during sessions? | Yes |

## 2. Follow-up directions

- 2026-12-26: no moving character, "because he will try to rush it to walk faster and get frustrated".
- 2026-12-26: "make it a home server on reggie on lan or similar. but really this could just be a static page for people to open on their phones, published on my marcelloavila.com/ website"; "this is a shared pomodoro timer with visual cues".
- 2026-12-26: a middle state after the wait and after play, each started by a button, "so that if he misses the window, the play time does not get cut"; state saved every 5 seconds; holding the first drawing for 5 seconds opens an admin panel with restart, stop, next stage and new times ("if 11 have passed of 15 and i'm cutting to 10, make it so 1min is left").
- 2026-12-26: "the readme should explain how it works in spanish. the name is kid-pomodoro. and the special menu has a link to the readme with few screenshots"; a slogan like "Ayuda a tu hijo a esperar mientras estás trabajando en casa".
