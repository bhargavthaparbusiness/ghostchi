# Ghostchi — Requirements

Project: Ghostchi — Your Tamagotchi Is Back, As A Ghost
Category: Resurrection (Kiroween 2026)
Stack: one static front-end page (HTML/CSS/vanilla JavaScript, no build step required). No backend, no API, no key, no login, no database. New project, started after 30 October 2026. No ComplyFleet code is submitted as this project.

## The idea in one line
The dead 1990s Tamagotchi returns as a ghost pet: a pixel-art ghost that lives in the browser, gets hungry, bored and tired in real time, and haunts you if you neglect it.

## Requirements

### 1. The pet
- WHEN the page loads, THE SYSTEM SHALL show one pixel-art ghost pet, floating, with a blinking animation.
- The pet SHALL have a face that changes with its mood (happy, hungry, sad, asleep, haunting).

### 2. Three meters, decaying in real time
- THE SYSTEM SHALL show three meters: Hunger, Mood, Energy. Each meter is a number from 0 to 100.
- Each meter SHALL decay as real time passes, even while the page is open.
- WHEN the page is closed and reopened, THE SYSTEM SHALL resume the meters from where real time has taken them, not reset them to 100.
- A meter SHALL never go below 0 or above 100, no matter what action or decay step runs.

### 3. Three actions
- THE SYSTEM SHALL offer exactly three actions: Feed (pumpkin candy), Play, Sleep.
- WHEN Feed is used, THE SYSTEM SHALL raise Hunger (and change the pet's face briefly to show eating).
- WHEN Play is used, THE SYSTEM SHALL raise Mood and lower Energy a little.
- WHEN Sleep is used, THE SYSTEM SHALL raise Energy and put the pet to sleep (face asleep, decay paused or slowed while asleep — pick one and state it in design.md).
- WHEN an action is used while its meter is already at 100, THE SYSTEM SHALL keep the meter at 100, not above it.

### 4. Moods
- THE SYSTEM SHALL derive the pet's mood from the meters: low Hunger = hungry face, low Mood = sad face, low Energy = sleepy face, all meters healthy = happy face.
- WHEN two or more meters are low at once, THE SYSTEM SHALL pick one mood by a fixed priority stated in design.md (do not pick randomly).

### 5. Persistence
- THE SYSTEM SHALL save the pet's state (meters + last-seen time) in localStorage on every change.
- WHEN the page is reopened, THE SYSTEM SHALL load the saved state and apply the decay for the time that passed while it was closed.
- WHEN no saved state exists (first visit), THE SYSTEM SHALL start all three meters at 100.

### 6. Haunt mode
- WHEN the pet has been neglected for a long time (all meters low, or a long gap since the last visit — threshold stated in design.md), THE SYSTEM SHALL enter haunt mode: the screen flickers gently and the pet whispers a line such as "tum kaha the..." ("where were you...").
- Haunt mode SHALL end when the user feeds, plays with, or puts the pet to sleep — it SHALL NOT kill the pet. The pet never dies again; it haunts instead.

### 7. Honesty limits (must not break)
- THE SYSTEM SHALL NOT claim any live data, API, or server. Everything on screen comes from the local state machine.
- THE SYSTEM SHALL NOT invent a backend, an account, or a score that is not in this spec.

## Acceptance test
- Load the page: pet visible, three meters at 100 on first visit.
- Wait and watch: meters fall over time; no meter ever leaves 0–100.
- Feed / Play / Sleep each move the right meter in the right direction.
- Close the browser, reopen later: the pet is still there, meters lower than when you left.
- Neglect it long enough: haunt mode appears; one action ends it.
