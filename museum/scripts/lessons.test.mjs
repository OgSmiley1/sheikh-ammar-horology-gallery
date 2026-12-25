// In Your Hands: every watch teaches, in both languages, and says nothing twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LESSONS } from '../dist/lessons.js';

const keys = [...readFileSync(new URL('./vitrine3d.src.js', import.meta.url), 'utf8').matchAll(/\{ id: \d+, key: '([\w-]+)'/g)].map(m => m[1]);
const steps = Object.entries(LESSONS).flatMap(([key, list]) => list.map((s, i) => [`${key} ${i + 1}`, s]));

test('every watch in the room has its lesson, and there is no lesson without a watch', () => {
  assert.deepEqual(Object.keys(LESSONS).sort(), keys.toSorted());
  for (const list of Object.values(LESSONS)) assert.ok(list.length >= 4 && list.length <= 5);
});

test('each step is written in both languages, short enough to read beside the watch', () => {
  for (const [name, s] of steps) for (const pair of [s.title, s.text, ...(s.labels || []).map(l => l.name)]) {
    const [ar, en] = pair;
    assert.match(ar, /[؀-ۿ]/, `${name}: Arabic`);
    assert.doesNotMatch(ar, /[A-Za-z]/, `${name}: Latin letters in the Arabic`);
    assert.match(en, /[A-Za-z]/, `${name}: English`);
    assert.doesNotMatch(en, /[؀-ۿ]/, `${name}: Arabic letters in the English`);
    assert.ok(ar.length <= 170 && en.length <= 200, `${name}: too long (${ar.length}/${en.length})`);
  }
  assert.equal(new Set(steps.map(([, s]) => s.text[1])).size, steps.length, 'a text is repeated');
});

test('the dark is explained in both languages, and only a stated glow colour is stated as fact', () => {
  const page = readFileSync(new URL('../dist/vitrine.js', import.meta.url), 'utf8'), block = page.slice(page.indexOf('const APPROX'), page.indexOf('const ar ='));
  const pairs = [...block.matchAll(/\['([^']+)', '([^']+)'\]/g)].map(m => [m[1], m[2]]);
  assert.equal(pairs.length, 5); // one for each kind of glow, and one for the watch that has none
  for (const [ar, en] of pairs) { assert.doesNotMatch(ar, /[A-Za-z]/); assert.match(ar, /[؀-ۿ]/); assert.doesNotMatch(en, /[؀-ۿ]/); if (/green|blue/i.test(en)) assert.match(en, /Chromalight/); }
});

test('every watch can be opened, and the chronograph and the tourbillon are taught', () => {
  for (const [key, list] of Object.entries(LESSONS)) assert.equal(list.at(-1).view.open, 1, `${key} ends opened`);
  assert.match(LESSONS['paul-newman'].map(s => s.text[1]).join(' '), /chronograph/);
  assert.match(LESSONS['royal-oak-tourbillon'].map(s => s.title[1]).join(' '), /tourbillon/);
});

test('nothing in a lesson names a price', () => {
  for (const [name, s] of steps) assert.doesNotMatch(s.text.join(' ') + s.title.join(' '), /price|\bAED\b|\$|درهم|دولار/i, name);
});
