'use strict';
// Window zoom for the cashier app (docs/UI-SCALE.md): Chromium-like steps, the keyboard rule, and the clamp for the saved factor.
const STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const clamp = f => { f = Number(f); if (!isFinite(f) || f <= 0) return 1; return Math.round(Math.min(2, Math.max(0.5, f)) * 100) / 100; };
function next(cur, dir) {   // dir: +1 bigger, -1 smaller, 0 reset
  if (!dir) return 1; cur = clamp(cur);
  if (dir > 0) { for (const s of STEPS) if (s > cur + 0.001) return s; return STEPS[STEPS.length - 1]; }
  for (let i = STEPS.length - 1; i >= 0; i--) if (STEPS[i] < cur - 0.001) return STEPS[i]; return STEPS[0];
}
// before-input-event input → +1 / -1 / 0, or null (not a zoom key). Ctrl (or Cmd) without Alt: = or + (also Ctrl+Shift+=, numpad +), - (numpad -), 0 (numpad 0).
function keyDir(input) {
  if (!input || input.type !== 'keyDown' || !(input.control || input.meta) || input.alt) return null;
  const k = String(input.key || ''), c = String(input.code || '');
  if (k === '=' || k === '+' || c === 'Equal' || c === 'NumpadAdd') return 1;
  if (k === '-' || k === '_' || c === 'Minus' || c === 'NumpadSubtract') return -1;
  if (k === '0' || c === 'Digit0' || c === 'Numpad0') return 0;
  return null;
}
module.exports = { STEPS, clamp, next, keyDir };
