# Submission notes for the parent agent (not part of the judged repo content)

## Devpost fields still needed
- [ ] Public GitHub repo URL (create repo `ghostchi`, MIT license detected from LICENSE file, push this folder — `.kiro` MUST be included, it is not gitignored)
- [ ] Live app URL (GitHub Pages or Vercel, static)
- [ ] Demo video: public YouTube, **under 3 minutes**
- [ ] Category: **Resurrection**
- [ ] Bonus prize to select: **Best Student Project: Resurrection** (requires student details in the form)

## Project description (paste-ready draft)

**Ghostchi — Your Tamagotchi Is Back, As A Ghost**

In 1997 everyone's Tamagotchi died. Ghostchi brings the dead virtual pet back — as a ghost. It lives in one static browser page, gets hungry, bored and tired in real time (even while the tab is closed), remembers you via localStorage, and when neglected too long it doesn't die again — it haunts you, whispering "tum kaha the..." ("where were you...").

Features: a pixel-art SVG ghost with seven faces driven by a fixed mood-priority rule; three real-time meters (Hunger, Mood, Energy); three actions (Feed pumpkin candy, Play, Sleep); gentle haunt mode with a slow purple flicker; zero backend, zero network calls, zero dependencies.

Built spec-first with Kiro: requirements/design/tasks specs and a steering doc in /.kiro fixed every decision (exact decay rates, mood priority, haunt trigger) before code was written, and fast-check property-based tests prove the core rule — no meter can ever leave 0–100 — across arbitrary action and decay sequences. Test suite: 27/27 passing.

## Kiro usage write-up
Use the "How Kiro was used" section of README.md — it is written to be pasted into the Devpost form.

## Demo video shot list (< 3 min, per full-process.md Phase 6)
1. (0:00–0:20) The hook: a 1997 Tamagotchi died. Show an old Tamagotchi image/clip briefly, then cut to Ghostchi's title: "It came back."
2. (0:20–1:10) Live demo: fresh pet at 100/100/100; press Feed (eating face), Play, Sleep (asleep face, Z z). Show the meters moving.
3. (1:10–1:40) Persistence proof: close the browser, reopen — same pet, meters lower. (Tip: pre-seed a state with low meters so this is instant on camera.)
4. (1:40–2:15) Haunt mode: neglected pet, flicker + "tum kaha the..." whisper; one Feed ends the haunting. "It never dies. It haunts."
5. (2:15–2:50) The Kiro story: show the /.kiro folder (specs, steering), the design.md decay table, and the test run — `npm test` → 27 passed. Close on the ghost, happy face.

## Honesty notes
- The app was built in the submission window (code written 2 Dec 2026) from the pre-prepared .kiro spec pack; do not claim a Kiro IDE hook was used — tasks.md step 7 (hook) is the only unticked build step besides deploy/submission.
- No Kiro credits were used; that fact does not need to be volunteered anywhere in the submission.
