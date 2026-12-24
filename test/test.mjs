// Run: npm test   (after building the sketch both ways, see the README)
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chip} from './chip.mjs';

const NORMAL = new URL('../build/normal/plant-waterer.ino.hex', import.meta.url);
const FAST = new URL('../build/fast/plant-waterer.ino.hex', import.meta.url);   // 0.5 s pump, 2 s soak
const BUTTON = 2, PUMP = 7, WARNING = 13;
const DRY = 580, WET = 300;

// soilAt(t, waterings) gives the sensor reading. `held` is when the button is down, in seconds.
function run(hex, seconds, soilAt, held = [-1, -1]) {
  const uno = chip(hex), runs = [];
  let on = 0;
  uno.watch(PUMP, high => { if (high) on = uno.now(); else runs.push([on, uno.now()]); });
  for (let t = 0; t < seconds; t += .01) {
    uno.adc.channelValues[0] = soilAt(t, runs.length) / 1024 * 5;
    uno.setPin(BUTTON, !(t >= held[0] && t < held[1]));
    uno.runUntil(t);
  }
  return {uno, runs, warning: uno.isHigh(WARNING), pump: uno.isHigh(PUMP)};
}

test('leaves wet soil alone', () => {
  const r = run(FAST, 2, () => WET);
  assert.equal(r.runs.length, 0);
  assert.match(r.uno.text, /Moisture: 9\d%/);
});
test('waters dry soil once, then stops when it is wet', () => {
  const r = run(FAST, 5, (t, waterings) => waterings ? WET : DRY);
  assert.deepEqual([r.runs.length, r.warning], [1, false]);
});
test('waits for the water to soak in', () => {
  const r = run(FAST, 4, () => DRY);
  const wait = r.runs[1][0] - r.runs[0][1];
  assert.ok(wait >= 2 && wait < 2.4, `${wait} s`);
});
test('gives up and warns after three waterings', () => {
  const r = run(FAST, 13, () => DRY);
  assert.deepEqual([r.runs.length, r.warning, r.pump], [3, true, false]);
  assert.match(r.uno.text, /Still dry/);
});
test('does not water when the sensor reading is impossible', () => {
  for (const reading of [0, 1000]) {
    const r = run(FAST, 2, () => reading);
    assert.deepEqual([r.runs.length, r.warning], [0, true]);
  }
});
test('the button waters once, even when held', () => {
  const r = run(FAST, 4, () => WET, [1, 3]);
  assert.equal(r.runs.length, 1);
});
test('waters for 3 seconds with the normal settings', () => {
  const r = run(NORMAL, 9, () => DRY);
  assert.equal(r.runs.length, 1);
  const length = r.runs[0][1] - r.runs[0][0];
  assert.ok(Math.abs(length - 3) < .05, `${length} s`);
});
