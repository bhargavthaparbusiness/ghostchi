(function () {
  'use strict';

  const DECAY_PER_MINUTE = Object.freeze({
    hunger: 1 / 3,
    mood: 1 / 4,
    energy: 1 / 5,
  });

  const SLEEP_ENERGY_PER_MINUTE = 1;

  const hasOwn = Object.prototype.hasOwnProperty;

  function clampMeter(v) {
    if (typeof v !== 'number' || Number.isNaN(v)) {
      return 0;
    }
    if (v <= 0) {
      return 0;
    }
    if (v >= 100) {
      return 100;
    }
    return v;
  }

  function createState(nowIso) {
    return {
      hunger: 100,
      mood: 100,
      energy: 100,
      sleeping: false,
      lastSeen: nowIso === undefined ? new Date().toISOString() : nowIso,
    };
  }

  function applyDecay(state, nowIso) {
    const nowMs = Date.parse(nowIso);
    const lastSeenMs = Date.parse(state.lastSeen);
    const elapsedMinutes =
      Number.isFinite(nowMs) && Number.isFinite(lastSeenMs)
        ? Math.max(0, (nowMs - lastSeenMs) / 60000)
        : 0;

    if (state.sleeping) {
      const hunger = clampMeter(
        state.hunger - elapsedMinutes * (DECAY_PER_MINUTE.hunger / 2)
      );
      const mood = clampMeter(
        state.mood - elapsedMinutes * (DECAY_PER_MINUTE.mood / 2)
      );
      const energy = clampMeter(
        state.energy + elapsedMinutes * SLEEP_ENERGY_PER_MINUTE
      );
      const sleeping = energy < 100;

      return {
        hunger,
        mood,
        energy,
        sleeping,
        lastSeen: nowIso,
      };
    }

    return {
      hunger: clampMeter(state.hunger - elapsedMinutes * DECAY_PER_MINUTE.hunger),
      mood: clampMeter(state.mood - elapsedMinutes * DECAY_PER_MINUTE.mood),
      energy: clampMeter(state.energy - elapsedMinutes * DECAY_PER_MINUTE.energy),
      sleeping: false,
      lastSeen: nowIso,
    };
  }

  function feed(state) {
    return {
      hunger: clampMeter(state.hunger + 25),
      mood: clampMeter(state.mood + 5),
      energy: clampMeter(state.energy),
      sleeping: false,
      lastSeen: state.lastSeen,
    };
  }

  function play(state) {
    return {
      hunger: clampMeter(state.hunger),
      mood: clampMeter(state.mood + 20),
      energy: clampMeter(state.energy - 10),
      sleeping: false,
      lastSeen: state.lastSeen,
    };
  }

  function sleep(state) {
    return {
      hunger: clampMeter(state.hunger),
      mood: clampMeter(state.mood),
      energy: clampMeter(state.energy),
      sleeping: true,
      lastSeen: state.lastSeen,
    };
  }

  function deriveMood(state) {
    if (state.sleeping) {
      return 'asleep';
    }
    if (state.hunger < 30) {
      return 'hungry';
    }
    if (state.energy < 30) {
      return 'sleepy';
    }
    if (state.mood < 30) {
      return 'sad';
    }
    return 'happy';
  }

  function isHaunting(state) {
    return state.hunger < 25 && state.mood < 25 && state.energy < 25;
  }

  function serialize(state) {
    return JSON.stringify({
      hunger: state.hunger,
      mood: state.mood,
      energy: state.energy,
      sleeping: state.sleeping,
      lastSeen: state.lastSeen,
    });
  }

  function deserialize(json, nowIso) {
    if (typeof json !== 'string') {
      return null;
    }

    let parsed;
    try {
      parsed = JSON.parse(json);
    } catch (_err) {
      return null;
    }

    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }

    if (
      !hasOwn.call(parsed, 'hunger') ||
      !hasOwn.call(parsed, 'mood') ||
      !hasOwn.call(parsed, 'energy') ||
      !hasOwn.call(parsed, 'sleeping') ||
      !hasOwn.call(parsed, 'lastSeen')
    ) {
      return null;
    }

    if (
      typeof parsed.hunger !== 'number' ||
      !Number.isFinite(parsed.hunger) ||
      typeof parsed.mood !== 'number' ||
      !Number.isFinite(parsed.mood) ||
      typeof parsed.energy !== 'number' ||
      !Number.isFinite(parsed.energy) ||
      typeof parsed.sleeping !== 'boolean' ||
      typeof parsed.lastSeen !== 'string' ||
      !Number.isFinite(Date.parse(parsed.lastSeen))
    ) {
      return null;
    }

    return {
      hunger: clampMeter(parsed.hunger),
      mood: clampMeter(parsed.mood),
      energy: clampMeter(parsed.energy),
      sleeping: parsed.sleeping,
      lastSeen: parsed.lastSeen,
    };
  }

  const GhostchiLogic = {
    DECAY_PER_MINUTE,
    SLEEP_ENERGY_PER_MINUTE,
    createState,
    clampMeter,
    applyDecay,
    feed,
    play,
    sleep,
    deriveMood,
    isHaunting,
    serialize,
    deserialize,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GhostchiLogic;
  }
  if (typeof window !== 'undefined') {
    window.GhostchiLogic = GhostchiLogic;
  }
})();
