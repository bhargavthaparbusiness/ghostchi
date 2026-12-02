(function () {
  'use strict';

  const STORAGE_KEY = 'ghostchi-state-v1';
  const TICK_INTERVAL_MS = 1000;
  const EATING_DURATION_MS = 1600;

  const MOOD_LINES = Object.freeze({
    happy: 'Ghostchi is content... for a ghost.',
    hungry: "Ghostchi's stomach growls from beyond the grave.",
    sad: 'Ghostchi feels forgotten.',
    sleepy: 'Ghostchi is fading... so sleepy.',
    asleep: 'Shhh. Ghostchi is recharging its ectoplasm.',
    eating: "Nom nom... pumpkin candy, a ghost's favourite.",
    haunting: 'You left me alone in the dark...',
  });

  const WHISPER_LINES = Object.freeze({
    happy: '~ boo ~',
    hungry: '...hungry...',
    sad: '...anyone there?',
    sleepy: '...yawn...',
    asleep: 'z z z...',
    eating: 'nom nom!',
    haunting: 'tum kaha the...',
  });

  const logic = window.GhostchiLogic;
  if (!logic) {
    return;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function loadRawState() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (_err) {
      return null;
    }
  }

  function saveState(nextState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, logic.serialize(nextState));
    } catch (_err) {
      // Ignore storage quota / privacy-mode errors gracefully
    }
  }

  function init() {
    const ghostSvg = document.getElementById('ghost-svg');
    const whisperEl = document.getElementById('whisper');
    const moodLineEl = document.getElementById('mood-line');
    const announcerEl = document.getElementById('mood-announcer');

    const btnFeed = document.getElementById('btn-feed');
    const btnPlay = document.getElementById('btn-play');
    const btnSleep = document.getElementById('btn-sleep');

    const meterEls = {
      hunger: {
        container: document.getElementById('meter-hunger'),
        bar: document.getElementById('bar-hunger'),
        value: document.getElementById('value-hunger'),
        track: document.getElementById('track-hunger'),
      },
      mood: {
        container: document.getElementById('meter-mood'),
        bar: document.getElementById('bar-mood'),
        value: document.getElementById('value-mood'),
        track: document.getElementById('track-mood'),
      },
      energy: {
        container: document.getElementById('meter-energy'),
        bar: document.getElementById('bar-energy'),
        value: document.getElementById('value-energy'),
        track: document.getElementById('track-energy'),
      },
    };

    let eatingUntil = 0;
    let eatingTimerId = null;
    let lastDisplayedFace = null;

    function clearEatingTimer() {
      if (eatingTimerId !== null) {
        window.clearTimeout(eatingTimerId);
        eatingTimerId = null;
      }
    }

    function scheduleEatingEnd() {
      clearEatingTimer();
      eatingTimerId = window.setTimeout(function () {
        eatingTimerId = null;
        render(state);
      }, EATING_DURATION_MS + 30);
    }

    function getDisplayFace(currentState) {
      if (Date.now() < eatingUntil) {
        return 'eating';
      }
      if (currentState.sleeping) {
        return 'asleep';
      }
      if (logic.isHaunting(currentState)) {
        return 'haunting';
      }
      return logic.deriveMood(currentState);
    }

    function updateMeter(key, rawValue) {
      const els = meterEls[key];
      const clamped = Math.max(0, Math.min(100, rawValue));
      const rounded = Math.round(clamped);

      els.bar.style.width = clamped + '%';
      els.value.textContent = String(rounded);
      els.track.setAttribute('aria-valuenow', String(rounded));
      els.container.classList.toggle('low', clamped < 30);
      els.container.classList.toggle('critical', clamped < 25);
    }

    function announceFaceChange(face, moodLine, whisperLine) {
      if (!announcerEl) {
        return;
      }
      if (face === 'haunting') {
        announcerEl.textContent =
          'Ghostchi is haunting you. ' + whisperLine + ' ' + moodLine;
      } else {
        announcerEl.textContent = 'Ghostchi is ' + face + '. ' + moodLine;
      }
    }

    function render(currentState) {
      updateMeter('hunger', currentState.hunger);
      updateMeter('mood', currentState.mood);
      updateMeter('energy', currentState.energy);

      const hauntingActive = logic.isHaunting(currentState) && !currentState.sleeping;
      document.body.classList.toggle('haunting', hauntingActive);

      const face = getDisplayFace(currentState);
      ghostSvg.setAttribute('data-face', face);

      const moodLine = MOOD_LINES[face] || MOOD_LINES.happy;
      const whisperLine = WHISPER_LINES[face] || WHISPER_LINES.happy;

      moodLineEl.textContent = moodLine;
      whisperEl.textContent = whisperLine;

      btnSleep.setAttribute('aria-pressed', currentState.sleeping ? 'true' : 'false');

      if (lastDisplayedFace !== null && face !== lastDisplayedFace) {
        announceFaceChange(face, moodLine, whisperLine);
      }
      lastDisplayedFace = face;
    }

    // Load or initialize state, apply decay for time away, and persist immediately
    const initialNow = nowIso();
    const deserialized = logic.deserialize(loadRawState(), initialNow);
    let state = logic.applyDecay(
      deserialized !== null ? deserialized : logic.createState(initialNow),
      initialNow
    );
    saveState(state);
    render(state);

    function handleFeed() {
      const now = nowIso();
      state = logic.feed(logic.applyDecay(state, now));
      eatingUntil = Date.now() + EATING_DURATION_MS;
      scheduleEatingEnd();
      saveState(state);
      render(state);
    }

    function handlePlay() {
      const now = nowIso();
      state = logic.play(logic.applyDecay(state, now));
      eatingUntil = 0;
      clearEatingTimer();
      saveState(state);
      render(state);
    }

    function handleSleep() {
      const now = nowIso();
      state = logic.sleep(logic.applyDecay(state, now));
      eatingUntil = 0;
      clearEatingTimer();
      saveState(state);
      render(state);
    }

    btnFeed.addEventListener('click', handleFeed);
    btnPlay.addEventListener('click', handlePlay);
    btnSleep.addEventListener('click', handleSleep);

    function tick() {
      state = logic.applyDecay(state, nowIso());
      saveState(state);
      render(state);
    }

    window.setInterval(tick, TICK_INTERVAL_MS);

    document.addEventListener('visibilitychange', function () {
      state = logic.applyDecay(state, nowIso());
      saveState(state);
      if (document.visibilityState === 'visible') {
        render(state);
      }
    });

    function saveBeforeExit() {
      state = logic.applyDecay(state, nowIso());
      saveState(state);
    }

    window.addEventListener('beforeunload', saveBeforeExit);
    window.addEventListener('pagehide', saveBeforeExit);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
