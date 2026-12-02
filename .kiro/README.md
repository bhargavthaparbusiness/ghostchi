# How to use this .kiro pack

This folder is ready to drop into the new Ghostchi repo. It was prepared on 2026-11-06, after the Ghostchi credit-fit research verified the idea qualifies for the flat 4,000-credit grant. Deliberately small: one spec, one steering doc — no API, no key, no backend, unlike the parked SAFEResurrected pack.

## What is inside
- `specs/ghostchi/requirements.md` — what the pet must do (ghost, 3 meters, 3 actions, moods, localStorage, haunt mode).
- `specs/ghostchi/design.md` — how it is built (one static page, PetState state machine, decay, mood priority, haunt trigger, property-based tests).
- `specs/ghostchi/tasks.md` — the build order, 9 steps, each with its check. Start at Task 1. Day 1 = core, Day 2 = polish + video.
- `steering/pixel-ghost-style.md` — pixel-art ghost style: one floating blinking ghost, dark Halloween palette, gentle haunt mode, phone-first layout.

## How to use it
1. Create the new public GitHub repo `ghostchi` with an MIT license.
2. Copy this whole `.kiro` folder into the repo root. Do NOT add `.kiro` to `.gitignore` — that can disqualify the submission.
3. Open the repo in Kiro. Ask Kiro to implement the spec, starting with `tasks.md` Task 1 (write the exact decay numbers and haunt trigger into `design.md` first).
4. Add a Kiro agent hook in Kiro itself (hook UI) that runs the tests on file save — do not hand-write a hook config file; use Kiro's own hook setup so the format is correct.
5. There is no API key, no `.env` file, and no secret anywhere in this project.

## What is still Bhargav's
- Kiro account + Kiro User ID (needed for the credit resubmit form, deadline 2 Dec 2026, 1:30 AM IST) + the Didit identity verification (government-ID photo + face photo) the form requires before a code is released.
- Pressing submit on the credit form, and redeeming the code when it arrives (redeem by 4 Dec 2026).
- Recording the demo video (script in `../full-process.md` Phase 6).

## Deliberately not invented here
- No decay numbers are asserted as final in these files: Task 1 requires writing the exact rates into `design.md` first, so the build is a decision, not a guess.
- No hook config JSON is included, because the exact Kiro hook file format was not verified — create the hook in Kiro's UI instead.
- Credit-fit facts (flat 4,000 allotment, no minimum scope/usage, unspent credits expire 31 Dec 2026 with no penalty, VCR Party Host precedent at 43.13 credits total) are from the research page delivered 2026-11-06, not from this pack.
