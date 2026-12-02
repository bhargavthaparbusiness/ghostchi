# Ghostchi — Design

## Overview
One static page. No server, no API, no build step. All logic is a small state machine in vanilla JavaScript, styled with CSS pixel art. State lives in localStorage.

## Page
- `/` (or `index.html`) — the whole app: ghost pet (CSS pixel art), three meter bars (Hunger, Mood, Energy), three buttons (Feed, Play, Sleep), a mood line, and the haunt-mode overlay text.
- No other pages. No login, no account, no database, no network calls at all.

## State
```js
type PetState = {
  hunger: number;   // 0-100
  mood: number;     // 0-100
  energy: number;   // 0-100
  sleeping: boolean;
  lastSeen: string; // ISO time of the last save
};
```
- State is saved to localStorage on every change and on a regular tick.
- On load: read the saved state, compute the minutes since `lastSeen`, apply decay for that gap, clamp every meter to 0–100, then render.

## Decay (exact numbers — DECIDED before build, 2026-12-02)
- **Hunger −1 per 3 minutes** (100 → 0 in 5 hours).
- **Mood −1 per 4 minutes** (100 → 0 in ~6.7 hours).
- **Energy −1 per 5 minutes** (100 → 0 in ~8.3 hours).
- The pet therefore needs attention roughly every few hours, as required.
- While `sleeping` is true (CHOSEN RULE): **Energy rises +1 per 1 minute** until it reaches 100, and **Hunger/Mood decay at half rate** (Hunger −1 per 6 minutes, Mood −1 per 8 minutes). When Energy reaches 100 the pet wakes (`sleeping` = false).
- Decay is computed from real elapsed time (fractional minutes since the last computation), applied on a 1-second tick and on load for the closed-page gap. Meters are clamped to 0–100 after every computation, not only at render time.
- Decay is monotonic between actions: between two user actions, no meter ever rises on its own (except Energy while sleeping, per the rule above).

## Actions
- Feed (pumpkin candy): Hunger +25 (clamped to 100). Small Mood +5.
- Play: Mood +20, Energy −10 (clamped to 0–100).
- Sleep: `sleeping` = true, Energy rises over time while asleep; waking (any other action, or Energy reaching 100) sets `sleeping` = false.
- Every action updates `lastSeen` and saves immediately.

## Moods (fixed priority, no randomness)
Priority order, highest first: asleep (when `sleeping`) → hungry (Hunger < 30) → sleepy (Energy < 30) → sad (Mood < 30) → happy (all meters ≥ 30). The face and the mood line follow this one rule.

## Haunt mode
- Trigger (CHOSEN, 2026-12-02): **all three meters below 25**. A long absence also lands here, because the decay rates above drive every meter to 0 within ~8.3 hours, so a >12-hour gap always returns to a haunting pet.
- Face/line display priority: transient eating face (1.6 s after Feed) → asleep (when `sleeping`) → haunting (when haunt mode is active) → hungry → sleepy → sad → happy. Mood derivation itself follows the fixed priority in the Moods section; haunt mode overlays the face and whisper line whenever it is active and the pet is not asleep.
- Effect: gentle CSS flicker on the page + the whisper line "tum kaha the..." near the pet. No jump scare, no sound by default.
- Exit: any of the three actions ends haunt mode. The pet never dies.

## UI
- Dark Halloween palette, pixel-art ghost drawn in CSS (no image file needed, or one small inline SVG — pick one).
- The ghost floats (CSS animation) and blinks. Meter bars are the biggest thing after the pet; buttons are large and tappable on a phone.
- One page, readable on mobile. No framework, no external font or library is required; if one is added, note it here.

## What is deliberately NOT in this app
- No backend, no API, no key, no login, no database, no network calls.
- No ComplyFleet code, branding, or data.
- No invented scores, streaks, or leaderboards.

## Testing (the Kiro evidence that matters for judging)
- Property-based tests (fast-check or equivalent) proving: (1) meters never leave 0–100 after any sequence of decay steps and actions; (2) decay is monotonic between actions; (3) saved state round-trips through localStorage unchanged (except for the decay applied on load).
- Unit test: mood priority order (asleep beats hungry beats sleepy beats sad beats happy).
- Manual check: load, wait, watch meters fall; close and reopen, meters lower; neglect to haunt mode, one action ends it.
