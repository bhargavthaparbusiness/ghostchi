'use strict';
// Headless smoke tests for app.js using a minimal DOM/localStorage shim.
// Proves the page wiring end-to-end: first visit, actions, persistence,
// offline decay while "away", haunt mode entry/exit, corrupt-save recovery.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert');

const ROOT = path.join(__dirname, '..');
const logicSrc = fs.readFileSync(path.join(ROOT, 'ghostchi-logic.js'), 'utf8');
const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');

function makeEl(id) {
  const classes = new Set();
  return {
    id,
    style: {},
    textContent: '',
    attrs: {},
    listeners: {},
    classList: {
      toggle(name, force) {
        if (force === undefined) { classes.has(name) ? classes.delete(name) : classes.add(name); }
        else if (force) { classes.add(name); } else { classes.delete(name); }
      },
      add(n) { classes.add(n); },
      remove(n) { classes.delete(n); },
      contains(n) { return classes.has(n); },
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
    click() { (this.listeners.click || []).forEach((f) => f()); },
  };
}

const IDS = ['ghost-svg', 'whisper', 'mood-line', 'mood-announcer',
  'btn-feed', 'btn-play', 'btn-sleep',
  'meter-hunger', 'bar-hunger', 'value-hunger', 'track-hunger',
  'meter-mood', 'bar-mood', 'value-mood', 'track-mood',
  'meter-energy', 'bar-energy', 'value-energy', 'track-energy'];

function boot(prefill) {
  const store = new Map(Object.entries(prefill || {}));
  const els = {};
  IDS.forEach((id) => { els[id] = makeEl(id); });
  const body = makeEl('body');
  const documentStub = {
    readyState: 'complete',
    body,
    visibilityState: 'visible',
    getElementById: (id) => els[id] || null,
    addEventListener() {},
  };
  const windowStub = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    setInterval: () => 0,
    setTimeout: (fn) => setTimeout(fn, 0),
    clearTimeout: (id) => clearTimeout(id),
    addEventListener() {},
  };
  const sandbox = { window: windowStub, document: documentStub, console, setTimeout, clearTimeout, Date, JSON, Math };
  vm.createContext(sandbox);
  vm.runInContext(logicSrc, sandbox, { filename: 'ghostchi-logic.js' });
  assert.ok(windowStub.GhostchiLogic, 'GhostchiLogic attached');
  vm.runInContext(appSrc, sandbox, { filename: 'app.js' });
  return { els, body, store, logic: windowStub.GhostchiLogic };
}

test('first visit: all meters at 100, happy face', () => {
  const { els } = boot();
  assert.strictEqual(els['value-hunger'].textContent, '100');
  assert.strictEqual(els['value-mood'].textContent, '100');
  assert.strictEqual(els['value-energy'].textContent, '100');
  assert.strictEqual(els['ghost-svg'].getAttribute('data-face'), 'happy');
});

test('feed at full hunger keeps 100 and shows the eating face', () => {
  const { els } = boot();
  els['btn-feed'].click();
  assert.strictEqual(els['value-hunger'].textContent, '100');
  assert.strictEqual(els['ghost-svg'].getAttribute('data-face'), 'eating');
});

test('neglected pet enters haunt mode with the whisper; one Play ends it', () => {
  const b0 = boot();
  const pre = {
    'ghostchi-state-v1': b0.logic.serialize({
      hunger: 10, mood: 10, energy: 10, sleeping: false,
      lastSeen: new Date().toISOString(),
    }),
  };
  const { els, body } = boot(pre);
  assert.strictEqual(els['ghost-svg'].getAttribute('data-face'), 'haunting');
  assert.strictEqual(body.classList.contains('haunting'), true);
  assert.strictEqual(els['whisper'].textContent, 'tum kaha the...');
  els['btn-play'].click();
  assert.strictEqual(body.classList.contains('haunting'), false);
  assert.notStrictEqual(els['ghost-svg'].getAttribute('data-face'), 'haunting');
});

test('sleeping pet, 30 minutes away: energy +30, hunger -5, mood -3.75', () => {
  const b0 = boot();
  const past = new Date(Date.now() - 30 * 60000).toISOString();
  const pre = {
    'ghostchi-state-v1': b0.logic.serialize({
      hunger: 90, mood: 90, energy: 50, sleeping: true, lastSeen: past,
    }),
  };
  const { els } = boot(pre);
  assert.strictEqual(els['value-energy'].textContent, '80');
  assert.strictEqual(els['value-hunger'].textContent, '85');
  assert.strictEqual(els['value-mood'].textContent, '86');
  assert.strictEqual(els['ghost-svg'].getAttribute('data-face'), 'asleep');
});

test('corrupt saved state recovers to a fresh pet at 100', () => {
  const { els } = boot({ 'ghostchi-state-v1': '{{corrupt' });
  assert.strictEqual(els['value-hunger'].textContent, '100');
});
