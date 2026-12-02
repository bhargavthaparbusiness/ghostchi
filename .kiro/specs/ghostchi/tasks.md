# Ghostchi — Tasks

Work in order. Tick each task only when its check passes. Day 1 = core, Day 2 = polish + video (see `../full-process.md`).

## 1. Repo + spec in place
- [ ] Create the new public GitHub repo `ghostchi` with an MIT license. Copy this whole `.kiro` folder into the repo root. Do NOT add `.kiro` to `.gitignore`.
- [x] Write the exact decay numbers and the haunt-mode trigger into `design.md` before writing any app code.
- [ ] Check: repo is public, license shows in About, `.kiro` is committed at the root.

## 2. Pet + meters + decay
- [x] Build `index.html`: pixel-art ghost (CSS), three meter bars, three buttons, mood line.
- [x] Implement the `PetState` state machine from `design.md`: decay tick, clamping to 0–100, mood priority rule.
- [x] Check: on first load all meters are 100; meters fall over time; no meter ever leaves 0–100.

## 3. Actions
- [x] Implement Feed (+25 Hunger, +5 Mood), Play (+20 Mood, −10 Energy), Sleep (sleeping state, Energy recovers).
- [x] Check: each button moves the right meter in the right direction; pressing Feed at Hunger 100 keeps it at 100.

## 4. Persistence
- [x] Save state to localStorage on every change; on load, apply decay for the time since `lastSeen`.
- [x] Check: close the browser, reopen later — the same pet is there with lower meters, not a reset pet.

## 5. Haunt mode
- [x] Implement the haunt trigger from `design.md`: gentle flicker + "tum kaha the..." whisper.
- [x] Check: neglect triggers haunt mode; any one action ends it; the pet never dies.

## 6. Property-based tests (the judging evidence)
- [x] Add property-based tests proving: meters stay in 0–100 for any sequence of decay + actions; decay is monotonic between actions; saved state round-trips through localStorage.
- [x] Add the mood-priority unit test.
- [x] Check: tests pass. Keep the test output — it goes in the Kiro write-up.

## 7. Hook
- [ ] In Kiro's own hook UI (not a hand-written JSON file), add a hook that runs the tests on save.
- [ ] Check: saving a file runs the tests and shows the result.

## 8. Polish + deploy
- [x] Polish the pixel-art ghost, faces, flicker, and mobile layout. Keep it one page.
- [ ] Deploy (GitHub Pages or Vercel — static only, no server needed).
- [ ] Check: open the live URL in an incognito window; pet, meters, actions, and persistence all work.

## 9. Submission pack (after deploy)
- [ ] Demo video (under 3 min, public YouTube) — script is in `full-process.md` Phase 6.
- [ ] Devpost description + Kiro usage write-up (specs / steering / hook / property-based tests, how spec-driven development changed the build).
- [ ] Final check against `full-process.md` Phase 6 before submitting. Submission deadline: 5 Dec 2026, 3:30 AM IST.
