# Steering — Pixel-ghost style rules

Read this before writing any Ghostchi UI code. These rules keep the pet looking like one character, not a pile of random Halloween clip-art.

## The pet
- One ghost, pixel-art style, drawn in CSS (or one small inline SVG). No photo, no stock image, no AI-generated picture file.
- The ghost floats (slow CSS up-down animation) and blinks. That is the whole idle animation — do not add spinning, shaking, or bouncing.
- Faces change only with mood: happy, hungry, sad, asleep, haunting. One face at a time, driven by the mood rule in `design.md`. Never show two faces at once.

## Colours and mood
- Dark Halloween palette: near-black background, pale ghost, orange accent (pumpkin candy), soft purple for haunt mode.
- Haunt mode is gentle: a slow flicker and the whisper line "tum kaha the...". No jump scare, no flashing fast enough to be uncomfortable, no sound by default.

## Layout
- One page, phone-first: pet on top, meters under it, three big buttons under the meters.
- Meter bars are the biggest thing after the pet. Numbers (0–100) may sit beside the bars but the bars carry the meaning.
- No framework, font, or library is required. If one is added, name it in `design.md` first.

## Rules
1. No backend, no API, no key, no login, no database, no network calls. If a line of code needs a network call, it does not belong in this app.
2. No meter may ever leave 0–100. Clamp after every decay step and every action, not only at render time.
3. The pet never dies. Neglect leads to haunt mode, never to a death screen.
4. State lives only in localStorage. Never invent a cloud save or an account.
