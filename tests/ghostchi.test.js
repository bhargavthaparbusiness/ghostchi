'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const fc = require('fast-check');

const {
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
} = require('../ghostchi-logic');

const BASE_ISO = '2026-12-02T12:00:00.000Z';

function addMinutes(iso, minutes) {
  return new Date(Math.round(Date.parse(iso) + minutes * 60000)).toISOString();
}

const meterArb = fc
  .double({ min: 0, max: 100, noNaN: true, noDefaultInfinity: true })
  .map((v) => (v === 0 ? 0 : v));

const isoDateArb = fc
  .integer({ min: Date.UTC(2020, 0, 1), max: Date.UTC(2035, 0, 1) })
  .map((ms) => new Date(ms).toISOString());

const validStateArb = fc.record({
  hunger: meterArb,
  mood: meterArb,
  energy: meterArb,
  sleeping: fc.boolean(),
  lastSeen: isoDateArb,
});

const elapsedMinutesArb = fc.double({
  min: 0,
  max: 2000,
  noNaN: true,
  noDefaultInfinity: true,
});

const stepArb = fc.oneof(
  fc.constant({ type: 'feed' }),
  fc.constant({ type: 'play' }),
  fc.constant({ type: 'sleep' }),
  fc.record({ type: fc.constant('decay'), minutes: elapsedMinutesArb })
);

function assertMetersInBounds(state) {
  for (const key of ['hunger', 'mood', 'energy']) {
    assert.equal(typeof state[key], 'number', `${key} must be a number`);
    assert.ok(Number.isFinite(state[key]), `${key} must be finite`);
    assert.ok(
      state[key] >= 0 && state[key] <= 100,
      `${key} (${state[key]}) must stay in [0, 100]`
    );
  }
}

describe('Property-based tests', () => {
  it('Property 1: meters stay within [0, 100] after every step of arbitrary action/decay sequences', () => {
    fc.assert(
      fc.property(
        validStateArb,
        fc.array(stepArb, { minLength: 1, maxLength: 50 }),
        (initialState, steps) => {
          let state = initialState;
          assertMetersInBounds(state);

          for (const step of steps) {
            const prevState = state;
            const before = { ...prevState };
            if (step.type === 'feed') {
              state = feed(prevState);
            } else if (step.type === 'play') {
              state = play(prevState);
            } else if (step.type === 'sleep') {
              state = sleep(prevState);
            } else {
              const nextIso = addMinutes(prevState.lastSeen, step.minutes);
              state = applyDecay(prevState, nextIso);
            }

            assertMetersInBounds(state);
            assert.deepStrictEqual(prevState, before);
          }
        }
      ),
      { numRuns: 300 }
    );
  });

  it('Property 2: decay monotonicity (awake never raises any meter; sleeping never raises hunger/mood and never lowers energy)', () => {
    fc.assert(
      fc.property(validStateArb, elapsedMinutesArb, (state, elapsedMinutes) => {
        const snapshot = { ...state };
        const nextIso = addMinutes(state.lastSeen, elapsedMinutes);
        const next = applyDecay(state, nextIso);

        // Never mutates input state
        assert.deepStrictEqual(state, snapshot);
        assertMetersInBounds(next);

        // Hunger and mood never rise during decay
        assert.ok(
          next.hunger <= state.hunger,
          `hunger rose from ${state.hunger} to ${next.hunger}`
        );
        assert.ok(
          next.mood <= state.mood,
          `mood rose from ${state.mood} to ${next.mood}`
        );

        if (state.sleeping) {
          assert.ok(
            next.energy >= state.energy,
            `sleeping energy fell from ${state.energy} to ${next.energy}`
          );
        } else {
          assert.ok(
            next.energy <= state.energy,
            `awake energy rose from ${state.energy} to ${next.energy}`
          );
        }
      }),
      { numRuns: 300 }
    );
  });

  it('Property 3: serialize/deserialize round-trips arbitrary valid states unchanged', () => {
    fc.assert(
      fc.property(validStateArb, (state) => {
        const json = serialize(state);
        assert.equal(typeof json, 'string');
        const restored = deserialize(json);
        assert.deepStrictEqual(restored, state);
      }),
      { numRuns: 300 }
    );
  });

  it('Property 4: deserialize returns null and never throws for arbitrary strings', () => {
    fc.assert(
      fc.property(fc.string(), (input) => {
        let result;
        assert.doesNotThrow(() => {
          result = deserialize(input, BASE_ISO);
        });
        assert.equal(result, null);
      }),
      { numRuns: 300 }
    );
  });
});

describe('Unit tests', () => {
  it('exports the decided decay rates and sleep recovery constant', () => {
    assert.ok(Math.abs(DECAY_PER_MINUTE.hunger - 1 / 3) < 1e-12);
    assert.ok(Math.abs(DECAY_PER_MINUTE.mood - 1 / 4) < 1e-12);
    assert.ok(Math.abs(DECAY_PER_MINUTE.energy - 1 / 5) < 1e-12);
    assert.equal(SLEEP_ENERGY_PER_MINUTE, 1);
  });

  it('createState initializes all meters to 100 and awake', () => {
    const state = createState(BASE_ISO);
    assert.deepStrictEqual(state, {
      hunger: 100,
      mood: 100,
      energy: 100,
      sleeping: false,
      lastSeen: BASE_ISO,
    });
  });

  it('clampMeter clamps out-of-range values to [0, 100]', () => {
    assert.equal(clampMeter(-10), 0);
    assert.equal(clampMeter(-0), 0);
    assert.equal(Object.is(clampMeter(-0), 0), true);
    assert.equal(clampMeter(42.5), 42.5);
    assert.equal(clampMeter(100), 100);
    assert.equal(clampMeter(150), 100);
    assert.equal(clampMeter(NaN), 0);
  });

  describe('mood priority', () => {
    it('asleep beats hungry, sleepy, sad, and happy', () => {
      const s = { hunger: 0, mood: 0, energy: 0, sleeping: true, lastSeen: BASE_ISO };
      assert.equal(deriveMood(s), 'asleep');
    });

    it('hungry beats sleepy, sad, and happy', () => {
      const s = { hunger: 29.9, mood: 0, energy: 0, sleeping: false, lastSeen: BASE_ISO };
      assert.equal(deriveMood(s), 'hungry');
    });

    it('sleepy beats sad and happy when hunger >= 30', () => {
      const s = { hunger: 30, mood: 0, energy: 29.9, sleeping: false, lastSeen: BASE_ISO };
      assert.equal(deriveMood(s), 'sleepy');
    });

    it('sad beats happy when hunger >= 30 and energy >= 30', () => {
      const s = { hunger: 30, mood: 29.9, energy: 30, sleeping: false, lastSeen: BASE_ISO };
      assert.equal(deriveMood(s), 'sad');
    });

    it('happy when all meters are >= 30 and awake', () => {
      const boundary = { hunger: 30, mood: 30, energy: 30, sleeping: false, lastSeen: BASE_ISO };
      assert.equal(deriveMood(boundary), 'happy');
      assert.equal(deriveMood(createState(BASE_ISO)), 'happy');
    });
  });

  describe('actions', () => {
    it('feed at hunger 100 keeps hunger at 100, boosts mood +5, wakes pet, and keeps lastSeen', () => {
      const initial = { hunger: 100, mood: 80, energy: 50, sleeping: true, lastSeen: BASE_ISO };
      const next = feed(initial);

      assert.deepStrictEqual(next, {
        hunger: 100,
        mood: 85,
        energy: 50,
        sleeping: false,
        lastSeen: BASE_ISO,
      });
      assert.equal(initial.mood, 80);
      assert.equal(initial.sleeping, true);
    });

    it('play boosts mood +20, lowers energy -10 clamped at 0, wakes pet, and keeps lastSeen', () => {
      const initial = { hunger: 60, mood: 50, energy: 5, sleeping: true, lastSeen: BASE_ISO };
      const next = play(initial);

      assert.deepStrictEqual(next, {
        hunger: 60,
        mood: 70,
        energy: 0,
        sleeping: false,
        lastSeen: BASE_ISO,
      });
      assert.equal(initial.energy, 5);
    });

    it('sleep sets sleeping=true without changing meters or lastSeen', () => {
      const initial = { hunger: 75, mood: 65, energy: 40, sleeping: false, lastSeen: BASE_ISO };
      const next = sleep(initial);

      assert.deepStrictEqual(next, {
        hunger: 75,
        mood: 65,
        energy: 40,
        sleeping: true,
        lastSeen: BASE_ISO,
      });
      assert.equal(initial.sleeping, false);
    });
  });

  describe('applyDecay', () => {
    it('over exactly 3 minutes lowers hunger by exactly 1 (within float tolerance)', () => {
      const initial = createState(BASE_ISO);
      const later = addMinutes(BASE_ISO, 3);
      const next = applyDecay(initial, later);

      assert.ok(Math.abs(next.hunger - 99) < 1e-9, `expected 99, got ${next.hunger}`);
      assert.ok(Math.abs(next.mood - 99.25) < 1e-9, `expected 99.25, got ${next.mood}`);
      assert.ok(Math.abs(next.energy - 99.4) < 1e-9, `expected 99.4, got ${next.energy}`);
      assert.equal(next.sleeping, false);
      assert.equal(next.lastSeen, later);
      assert.equal(initial.hunger, 100);
    });

    it('sleeping pet recovers energy (+1/min), decays hunger/mood at half rate, and wakes at energy 100', () => {
      const initial = { hunger: 60, mood: 60, energy: 80, sleeping: true, lastSeen: BASE_ISO };

      // After 10 minutes: energy reaches 90, still asleep
      const midIso = addMinutes(BASE_ISO, 10);
      const mid = applyDecay(initial, midIso);
      assert.ok(Math.abs(mid.energy - 90) < 1e-9);
      assert.ok(Math.abs(mid.hunger - (60 - 10 / 6)) < 1e-9);
      assert.ok(Math.abs(mid.mood - (60 - 10 / 8)) < 1e-9);
      assert.equal(mid.sleeping, true);

      // After another 10 minutes: energy reaches 100, pet wakes up
      const wakeIso = addMinutes(midIso, 10);
      const awake = applyDecay(mid, wakeIso);
      assert.equal(awake.energy, 100);
      assert.equal(awake.sleeping, false);
      assert.equal(awake.lastSeen, wakeIso);
    });

    it('handles negative elapsed time (clock skew) without raising meters', () => {
      const initial = { hunger: 50, mood: 50, energy: 50, sleeping: false, lastSeen: BASE_ISO };
      const earlier = addMinutes(BASE_ISO, -30);
      const next = applyDecay(initial, earlier);

      assert.deepStrictEqual(next, {
        hunger: 50,
        mood: 50,
        energy: 50,
        sleeping: false,
        lastSeen: earlier,
      });
    });
  });

  describe('isHaunting', () => {
    it('returns true only when all three meters are strictly below 25', () => {
      assert.equal(
        isHaunting({ hunger: 24.9, mood: 24.9, energy: 24.9, sleeping: false, lastSeen: BASE_ISO }),
        true
      );
      assert.equal(
        isHaunting({ hunger: 0, mood: 0, energy: 0, sleeping: false, lastSeen: BASE_ISO }),
        true
      );
      assert.equal(
        isHaunting({ hunger: 25, mood: 20, energy: 20, sleeping: false, lastSeen: BASE_ISO }),
        false
      );
      assert.equal(
        isHaunting({ hunger: 20, mood: 25, energy: 20, sleeping: false, lastSeen: BASE_ISO }),
        false
      );
      assert.equal(
        isHaunting({ hunger: 20, mood: 20, energy: 25, sleeping: false, lastSeen: BASE_ISO }),
        false
      );
      assert.equal(isHaunting(createState(BASE_ISO)), false);
    });
  });

  describe('deserialize validation', () => {
    it('clamps valid finite out-of-range numbers to [0, 100]', () => {
      const raw = JSON.stringify({
        hunger: 140,
        mood: -20,
        energy: 55.5,
        sleeping: false,
        lastSeen: BASE_ISO,
      });
      assert.deepStrictEqual(deserialize(raw, BASE_ISO), {
        hunger: 100,
        mood: 0,
        energy: 55.5,
        sleeping: false,
        lastSeen: BASE_ISO,
      });
    });

    it('returns null for corrupt, non-object, or incomplete inputs', () => {
      const badInputs = [
        null,
        undefined,
        123,
        '',
        'not json',
        'null',
        '[]',
        '42',
        '"hello"',
        '{}',
        JSON.stringify({ hunger: 50, mood: 50, energy: 50, sleeping: false }),
        JSON.stringify({ hunger: '50', mood: 50, energy: 50, sleeping: false, lastSeen: BASE_ISO }),
        JSON.stringify({ hunger: 50, mood: null, energy: 50, sleeping: false, lastSeen: BASE_ISO }),
        JSON.stringify({ hunger: 50, mood: 50, energy: 50, sleeping: 'no', lastSeen: BASE_ISO }),
        JSON.stringify({ hunger: 50, mood: 50, energy: 50, sleeping: false, lastSeen: 'not-a-date' }),
      ];

      for (const bad of badInputs) {
        assert.equal(deserialize(bad, BASE_ISO), null);
      }
    });
  });

  describe('browser global compatibility', () => {
    it('attaches window.GhostchiLogic when loaded without CommonJS module', () => {
      const code = fs.readFileSync(
        path.join(__dirname, '..', 'ghostchi-logic.js'),
        'utf8'
      );
      const sandbox = { window: {} };
      vm.runInNewContext(code, sandbox);

      const api = sandbox.window.GhostchiLogic;
      assert.ok(api, 'window.GhostchiLogic should be defined');
      assert.equal(typeof api.createState, 'function');
      assert.equal(typeof api.applyDecay, 'function');
      assert.equal(typeof api.feed, 'function');
      assert.equal(typeof api.play, 'function');
      assert.equal(typeof api.sleep, 'function');
      assert.equal(typeof api.deriveMood, 'function');
      assert.equal(typeof api.isHaunting, 'function');
      assert.equal(typeof api.serialize, 'function');
      assert.equal(typeof api.deserialize, 'function');
      assert.equal(api.SLEEP_ENERGY_PER_MINUTE, 1);
      assert.deepStrictEqual({ ...api.createState(BASE_ISO) }, createState(BASE_ISO));
    });
  });
});
