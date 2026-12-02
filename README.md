# Ghostchi 👻 — Your Tamagotchi Is Back, As A Ghost

**Kiroween 2026 · Category: Resurrection**

In 1997, everyone's Tamagotchi died. The battery ran out, school got busy, and a tiny pixel pet starved in a drawer somewhere.

Ghostchi is that pet, back from the dead — as a ghost. It lives in your browser, gets hungry, bored and tired in **real time**, remembers you between visits, and if you neglect it too long it does the one thing a ghost pet can do:

**It doesn't die again. It haunts you instead.**

> *"tum kaha the..."* — "where were you..."

## ▶ Live demo

<!-- Parent/deploy step: paste the GitHub Pages (or Vercel) URL here. -->
_Open `index.html` in any browser — that's the whole install._

## What it does

- **One pixel-art ghost pet** (inline SVG, drawn on a 16×16 pixel grid) that floats, blinks, and changes its face with its mood: happy, hungry, sad, sleepy, asleep, haunting — plus a brief eating face when fed.
- **Three meters — Hunger, Mood, Energy (0–100)** — that decay in real time while the page is open *and while it's closed*. Leave for a day and you come back to a very different pet.
- **Three actions** — **Feed** it pumpkin candy, **Play** with it, or put it to **Sleep** so its energy recovers.
- **Persistence** — state is saved to `localStorage` on every change; reopen the page and the same pet is there, decayed by exactly the time you were gone.
- **Haunt mode** — when all three meters fall below 25, the page dims into a slow, gentle purple flicker and Ghostchi whispers *"tum kaha the..."*. Any single action ends the haunting. The pet never dies; there is no death screen, ever.
- **Zero infrastructure** — no backend, no API, no account, no network calls. One static page: HTML, CSS and vanilla JavaScript.

## How to run

```bash
# Option 1: just open the file
open index.html        # or double-click it

# Option 2: any static server
npx serve .            # or: python3 -m http.server
```

Works from `file://`, GitHub Pages, Vercel — anywhere static files are served. Phone-first layout; the buttons are big enough for thumbs and guilt.

## How it works

All logic is a small, pure state machine in `ghostchi-logic.js` (no DOM, no dependencies), wired to the page by `app.js`.

**State**

```js
{ hunger, mood, energy, sleeping, lastSeen }  // meters are floats, clamped to 0–100 after every step
```

**Decay (decided in the design spec before any code was written)**

| Meter  | Awake            | While asleep              |
|--------|------------------|---------------------------|
| Hunger | −1 per 3 minutes | −1 per 6 minutes (half)   |
| Mood   | −1 per 4 minutes | −1 per 8 minutes (half)   |
| Energy | −1 per 5 minutes | **+1 per minute** (wakes at 100) |

**Actions** — Feed: Hunger +25, Mood +5 · Play: Mood +20, Energy −10 · Sleep: sets `sleeping` (any other action wakes the pet).

**Mood priority (fixed, never random)** — asleep → hungry (Hunger < 30) → sleepy (Energy < 30) → sad (Mood < 30) → happy.

**Haunt trigger** — all three meters below 25. (A >12-hour absence lands here too: decay takes every meter to 0 within ~8.3 hours.)

## Testing — the meters can *never* break

The one hard rule of this project: **no meter may ever leave 0–100**, no matter what sequence of actions, decay steps, or saved-state corruption happens. That rule is not eyeballed — it is proven with **property-based tests** (fast-check), plus unit tests and headless DOM-shim smoke tests for the full page wiring.

```bash
npm install   # dev tooling only (fast-check); the app itself has zero dependencies
npm test
```

**Result: 27 tests, 27 passed, 0 failed** — including:

- *Property:* for arbitrary sequences of Feed/Play/Sleep and decay steps, every meter stays in [0, 100] after every step (300 random runs).
- *Property:* decay is monotonic between actions — meters never rise on their own (except Energy while sleeping, by design).
- *Property:* saved state round-trips through serialize/deserialize unchanged; corrupt saves return `null` instead of throwing.
- *Unit:* the full mood-priority order, clamping at 100/0, the exact 3-minute hunger decay, sleep recovery and wake-at-100, the haunt trigger.
- *Smoke:* first visit at 100 · feed at 100 stays 100 · neglected pet haunts and one action ends it · a sleeping pet 30 minutes later shows exactly Energy +30 / Hunger −5 / Mood −3.75.

## How Kiro was used (spec-driven development)

Ghostchi was built **spec-first**, using the Kiro workflow artifacts in [`/.kiro`](.kiro/) at the root of this repo:

- **Specs** — [`.kiro/specs/ghostchi/requirements.md`](.kiro/specs/ghostchi/requirements.md) states the behaviour in SHALL form; [`design.md`](.kiro/specs/ghostchi/design.md) fixes the state machine, the *exact* decay numbers, the mood priority and the haunt trigger **before** any code existed — the build was an implementation of decisions, not a guessing session; [`tasks.md`](.kiro/specs/ghostchi/tasks.md) is the 9-step build order, ticked as each check passed.
- **Steering** — [`.kiro/steering/pixel-ghost-style.md`](.kiro/steering/pixel-ghost-style.md) kept the UI honest: one ghost, one face at a time, gentle haunt (no jump scares), phone-first, and the hard rules (no network, clamp everything, the pet never dies).
- **Property-based testing** — the spec's "meters never leave 0–100" requirement became fast-check properties over arbitrary action/decay sequences. PBT is what makes the claim *proven* rather than *probably fine* — it exercises thousands of state sequences no hand-written test list would cover, including corrupt-save recovery.
- **Hooks** — `tasks.md` step 7 calls for a Kiro agent hook that runs the test suite on save; the same suite is wired to `npm test` so the check runs identically outside the IDE.

Compared with vibe coding, the spec-driven route front-loaded every argument (decay rates, sleep behaviour, haunt trigger, mood ties) into documents that could be reviewed in minutes — the code then had exactly one correct thing to do at each step, and the property tests verified it did.

## Project structure

```
.
├── index.html          # the whole app (one page)
├── styles.css          # haunted handheld shell, pixel ghost, flicker, meters
├── app.js              # DOM wiring: tick, render, actions, persistence
├── ghostchi-logic.js   # pure state machine (browser + Node, zero deps)
├── tests/
│   ├── ghostchi.test.js   # fast-check properties + unit tests
│   └── app-smoke.test.js  # headless DOM-shim end-to-end checks
├── .kiro/              # specs + steering that drove the build (do not gitignore!)
├── package.json        # dev tooling only — no runtime dependencies
└── LICENSE             # MIT
```

## License

MIT — see [LICENSE](LICENSE). Built for Kiroween 2026. No ComplyFleet code, no backend, no tracking — just a ghost.
