'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const z = require('../lib/zoom');
test('zoom steps: bigger / smaller / reset, clamped 0.5–2', () => {
  assert.equal(z.next(1, 1), 1.1); assert.equal(z.next(1, -1), 0.9); assert.equal(z.next(0.9, -1), 0.8); assert.equal(z.next(0.83, -1), 0.8); assert.equal(z.next(0.83, 1), 0.9);
  assert.equal(z.next(0.5, -1), 0.5); assert.equal(z.next(2, 1), 2); assert.equal(z.next(0.7, 0), 1);
  assert.equal(z.clamp('x'), 1); assert.equal(z.clamp(0), 1); assert.equal(z.clamp(9), 2); assert.equal(z.clamp(0.1), 0.5); assert.equal(z.clamp(0.8), 0.8);
});
test('zoom keys: Ctrl+= / Ctrl+Shift+= (+) / Ctrl+- / Ctrl+0 / numpad; not with Alt, not keyUp, not plain keys, not Ctrl+P', () => {
  const k = (key, o) => z.keyDir({ type: 'keyDown', control: true, key, ...(o || {}) });
  assert.equal(k('='), 1); assert.equal(k('+', { shift: true }), 1); assert.equal(k('-'), -1); assert.equal(k('0'), 0);
  assert.equal(k('', { code: 'NumpadAdd' }), 1); assert.equal(k('', { code: 'NumpadSubtract' }), -1); assert.equal(k('', { code: 'Numpad0' }), 0);
  assert.equal(z.keyDir({ type: 'keyDown', meta: true, key: '=' }), 1);
  assert.equal(k('=', { alt: true }), null); assert.equal(k('p'), null); assert.equal(z.keyDir({ type: 'keyUp', control: true, key: '=' }), null); assert.equal(z.keyDir({ type: 'keyDown', key: '=' }), null);
});
