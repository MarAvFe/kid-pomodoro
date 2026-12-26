# ¿Cuánto falta?

**A wait shown as a row of drawings, for a child who can't read a clock yet: drawings fade as time passes, and the green ones are when you play together.**

<img src="docs/screenshots/work.png" alt="Five drawings in a row: two faded, the third outlined, the last one green with a ball" width="600">
<img src="docs/screenshots/ready.png" alt="Green screen with a ball and the words ¡A jugar!" width="600">

There is no sound, no numbers and no reaction to normal touches, on purpose: the child looks, gets the answer and goes back to playing.
The screens are in Spanish.

## Use it

| Do | What happens |
|----|--------------|
| Press the top right corner for 5 seconds | The parent's controls open (they close by themselves after 15 seconds) |
| Choose a wait | It starts at once |
| The screen turns green | The wait is over. It stays green until you arrive, so a late call never eats play time |
| Corner, then "Empezar a jugar" | Play time starts |
| Corner, then "Pausar" or "Terminar" | Pause (the outline turns dashed), or end after a second tap |

Closing or reloading the page doesn't lose the session. Each device has its own session.

## On a wall or shelf tablet

1. Open the page and keep the tablet plugged in, out of reach.
2. Settings → Security → Screen pinning: on, asking for the PIN to unpin. Then pin the browser.
3. Developer options → Stay awake while charging: on.
4. Notifications off, volume at zero.

## Your own times and drawings

Host your own copy and edit `config.js`. Put photos of your child's drawings in a `drawings/` folder and list them there.
A drawing that doesn't load is replaced by a simple shape.

## Licence

MIT, see [LICENSE](LICENSE). How it was made: [PROMPT.md](PROMPT.md).
